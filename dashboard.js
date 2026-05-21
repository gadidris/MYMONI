document.addEventListener("DOMContentLoaded", () => {
    // Vérification stricte de la session de l'agent
    const isAuth = localStorage.getItem("tudjenge_is_auth");
    if (isAuth !== "true") {
        alert("Accès refusé. Veuillez d'abord vous inscrire.");
        window.location.href = "index.html";
        return;
    }

    // Récupération des informations de session
    const agentName = localStorage.getItem("tudjenge_agent_name");
    const agentId = localStorage.getItem("tudjenge_agent_id");
    const apiKey = localStorage.getItem("tudjenge_api_key");

    // Affichage des informations de l'agent sur l'interface
    document.getElementById("display-agent-name").textContent = agentName;
    document.getElementById("display-agent-id").textContent = agentId;

    const ounceDisplay = document.getElementById("gold-ounce-price");
    const gramDisplay = document.getElementById("gold-gram-price");
    const statusBox = document.getElementById("oracle-status-box");

    const CONSTANTE_ONCE_GRAMMES = 31.1; // Règle universelle immuable

    async function appelerOracleFinancier() {
        // Endpoint officiel GoldAPI pour l'Or (XAU) en Dollars (USD)
        const url = "https://www.goldapi.io/api/XAU/USD";

        const options = {
            method: 'GET',
            headers: {
                'x-access-token': apiKey,
                'Content-Type': 'application/json'
            }
        };

        try {
            const response = await fetch(url, options);
            
            if (!response.ok) {
                throw new Error("Clé API invalide ou limite de requêtes atteinte.");
            }

            const data = await response.json();
            
            // Extraction de la valeur brute retournée par l'API
            const pricePerOunce = parseFloat(data.price);
            
            // Calcul mathématique précis du gramme d'or
            const pricePerGram = pricePerOunce / CONSTANTE_ONCE_GRAMMES;

            // Affichage formaté sur l'écran professionnel de l'agent
            ounceDisplay.textContent = pricePerOunce.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            gramDisplay.textContent = pricePerGram.toFixed(4);

            // Diffusion des taux de l'API à tout le système pour l'octroi et le remboursement
            localStorage.setItem("current_gold_price_ounce", pricePerOunce);
            localStorage.setItem("current_gold_price_gram", pricePerGram.toFixed(4));

            // Mise à jour visuelle du statut du système
            statusBox.style.backgroundColor = "rgba(16, 185, 129, 0.1)";
            statusBox.style.borderColor = "#10b981";
            statusBox.style.color = "#10b981";
            statusBox.style.fontWeight = "600";
            statusBox.style.animation = "fadeIn 0.3s ease";
            statusBox.textContent = "● Oracle GoldAPI connecté en temps réel • Données synchronisées";

        } catch (error) {
            console.error("Erreur de connexion API : ", error);
            statusBox.style.backgroundColor = "rgba(239, 68, 68, 0.1)";
            statusBox.style.borderColor = "var(--accent-red)";
            statusBox.style.color = "var(--accent-red)";
            statusBox.textContent = "⚠️ Échec de la synchronisation API. Vérifiez votre clé d'accès ou votre connexion.";
            
            // Fixation des valeurs de secours par défaut si l'API échoue
            ounceDisplay.textContent = "2,000.00";
            gramDisplay.textContent = "64.3041";
            localStorage.setItem("current_gold_price_ounce", 2000);
            localStorage.setItem("current_gold_price_gram", 64.3041);
        }
    }

    // Exécution immédiate au chargement du panneau
    appelerOracleFinancier();
});