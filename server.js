const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const fetch = require('node-fetch');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

// 1. CONNEXION À LA BASE DE DONNÉES MYSQL
const db = mysql.createConnection({
    host: 'localhost',       // Changez par l'IP de votre serveur cloud en production
    user: 'root',            // Votre utilisateur MySQL
    password: '',            // Votre mot de passe MySQL (laisser vide pour WampServer par défaut)
    database: 'tudjenge_maymoni_db'
});

db.connect((err) => {
    if (err) {
        console.error('⚠️ Échec de connexion à MySQL :', err);
        return;
    }
    console.log('✅ Connecté avec succès à la base de données centrale MySQL.');
});

const CONFIG_FILE = './server_config.json';
let cachedApiKey = "";

// Charger la clé API au démarrage si elle existe
if (fs.existsSync(CONFIG_FILE)) {
    const configData = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    cachedApiKey = configData.gold_api_key || "";
}

// =========================================================================
// INTERFACE 1 & SECURE : CONFIGURATION ET ORACLE
// =========================================================================

app.get('/api/config-status', (req, res) => {
    db.query("SELECT param_value FROM app_config WHERE param_key = 'api_configured'", (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ isConfigured: results[0]?.param_value === 'true' });
    });
});

app.post('/api/setup-key', (req, res) => {
    const { api_key } = req.body;
    if (!api_key || api_key.length < 10) return res.status(400).json({ error: "Clé API invalide." });

    db.query("SELECT param_value FROM app_config WHERE param_key = 'api_configured'", (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results[0]?.param_value === 'true') return res.status(403).json({ error: "Application déjà configurée." });

        fs.writeFileSync(CONFIG_FILE, JSON.stringify({ gold_api_key: api_key }), 'utf8');
        cachedApiKey = api_key;

        db.query("UPDATE app_config SET param_value = 'true' WHERE param_key = 'api_configured'", (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: "Clé API verrouillée sur le serveur." });
        });
    });
});

app.get('/api/gold-price', async (req, res) => {
    if (!cachedApiKey) return res.status(500).json({ error: "Aucune clé API configurée." });

    try {
        const response = await fetch("https://www.goldapi.io/api/XAU/USD", {
            headers: { 'x-access-token': cachedApiKey, 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        const pricePerOunce = parseFloat(data.price);
        const pricePerGram = pricePerOunce / 31.1;

        // Enregistrement automatique dans l'historique SQL
        db.query('INSERT INTO gold_rates_history (price_per_ounce_usd, price_per_gram_usd) VALUES (?, ?)', 
        [pricePerOunce, pricePerGram]);

        res.json({ price_per_ounce: pricePerOunce, price_per_gram: pricePerGram });
    } catch (error) {
        res.status(500).json({ error: "Erreur de connexion avec l'Oracle mondial." });
    }
});

// =========================================================================
// INTERFACE 2 : GESTION DES CLIENTS (KYC)
// =========================================================================

// Récupérer tous les clients
app.get('/api/clients', (req, res) => {
    db.query('SELECT * FROM clients ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Ajouter un nouveau client
app.post('/api/clients', (req, res) => {
    const { nom, telephone } = req.body;
    db.query('INSERT INTO clients (nom, telephone) VALUES (?, ?)', [nom, telephone], (err, result) => {
        if (err) return res.status(500).json({ error: "Ce numéro de téléphone est déjà enregistré." });
        res.json({ message: "Client inscrit au registre avec succès.", clientId: result.insertId });
    });
});

// =========================================================================
// INTERFACE 3 : OCTROI DE CRÉDIT INDEXÉ
// =========================================================================

app.post('/api/loans', (req, res) => {
    const { client_id, agent_id, amount_usd, gold_weight } = req.body;
    const query = 'INSERT INTO loans (client_id, agent_id, amount_usd_at_grant, gold_weight_grams, status) VALUES (?, ?, ?, ?, "actif")';
    
    db.query(query, [client_id, agent_id, amount_usd, gold_weight], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Obligation d'or enregistrée avec succès.", loanId: result.insertId });
    });
});

// =========================================================================
// INTERFACE 4 : TRAITEMENT DES REMBOURSEMENTS RÉÉVALUÉS
// =========================================================================

// Récupérer les prêts actifs avec les informations des clients (Jointure SQL)
app.get('/api/loans/active', (req, res) => {
    const query = `
        SELECT loans.id, loans.gold_weight_grams, loans.amount_usd_at_grant, clients.nom 
        FROM loans 
        JOIN clients ON loans.client_id = clients.id 
        WHERE loans.status = 'actif'`;
        
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Solder un crédit et insérer l'écriture comptable de remboursement
app.post('/api/repayments', (req, res) => {
    const { loan_id, agent_id, gold_rate_now, amount_usd_received } = req.body;

    // Utilisation d'une transaction SQL pour garantir que si une étape échoue, tout s'annule
    db.beginTransaction((err) => {
        if (err) return res.status(500).json({ error: err.message });

        // 1. Insérer le reçu dans la table repayments
        const queryRepayment = 'INSERT INTO repayments (loan_id, agent_id, gold_rate_gram_at_repayment, amount_usd_received) VALUES (?, ?, ?, ?)';
        db.query(queryRepayment, [loan_id, agent_id, gold_rate_now, amount_usd_received], (err) => {
            if (err) {
                return db.rollback(() => res.status(500).json({ error: "Erreur lors de l'encaissement." }));
            }

            // 2. Mettre à jour le statut du prêt en 'solde'
            db.query('UPDATE loans SET status = "solde" WHERE id = ?', [loan_id], (err) => {
                if (err) {
                    return db.rollback(() => res.status(500).json({ error: "Erreur de clôture du dossier." }));
                }

                // Valider définitivement la double opération dans MySQL
                db.commit((err) => {
                    if (err) return db.rollback(() => res.status(500).json({ error: err.message }));
                    res.json({ success: true, message: "Crédit soldé et archivé en base de données." });
                });
            });
        });
    });
});

// =========================================================================
// INTERFACE 5 : AUDIT & STATISTIQUES ADMINISTRATIVES
// =========================================================================

app.get('/api/stats/summary', (req, res) => {
    const query = `
        SELECT 
            IFNULL(SUM(CASE WHEN status = 'actif' THEN gold_weight_grams END), 0) AS total_gold_active,
            IFNULL(SUM(amount_usd_at_grant), 0) AS total_initial_usd
        FROM loans`;
        
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

app.get('/api/stats/logs', (req, res) => {
    const query = `
        SELECT loans.id, clients.nom, loans.gold_weight_grams, loans.amount_usd_at_grant, loans.status 
        FROM loans 
        JOIN clients ON loans.client_id = clients.id 
        ORDER BY loans.id DESC`;
        
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// DÉMARRAGE DU BACKEND
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Serveur Fintech TUDJENGE opérationnel sur http://localhost:${PORT}`);
});