document.addEventListener("DOMContentLoaded", () => {
    // Barrière de sécurité : Vérification de la session
    const isAuth = localStorage.getItem("tudjenge_is_auth");
    if (isAuth !== "true") {
        window.location.href = "index.html";
        return;
    }

    const statsTableBody = document.getElementById("stats-table-body");
    const statTotalGold = document.getElementById("stat-total-gold");
    const statTotalUsd = document.getElementById("stat-total-usd");
    const statInitialUsd = document.getElementById("stat-initial-usd");

    // Extraction du taux actuel calculé par l'API sur le tableau de bord
    const currentPriceGram = parseFloat(localStorage.getItem("current_gold_price_gram")) || 64.3041;

    // Chargement de l'ensemble des prêts enregistrés
    const loans = JSON.parse(localStorage.getItem("tudjenge_loans")) || [];

    function compilerDonneesFinancieres() {
        let cumulPoidsOrActif = 0;
        let cumulCapitalInitial = 0;

        statsTableBody.innerHTML = "";

        if (loans.length === 0) {
            statsTableBody.innerHTML = `<tr><td colspan="5" style="padding: 20px; text-align: center; color: var(--text-muted); font-style: italic;">Aucun engagement enregistré dans le système.</td></tr>`;
            return;
        }

        loans.forEach(loan => {
            const poids = parseFloat(loan.goldWeightGrams);
            const initialUsd = parseFloat(loan.amountUsdAtGrant);

            // Règle de calcul : Seuls les prêts en cours (actifs) représentent l'or possédé en portefeuille
            if (loan.status === "actif") {
                cumulPoidsOrActif += poids;
            }
            cumulCapitalInitial += initialUsd;

            // Construction de la ligne d'audit
            const row = document.createElement("tr");
            row.style.borderBottom = "1px solid var(--border-color)";
            row.className = "animate-fade-in";

            // Stylisation pro du statut (sans fioriture, lisibilité maximale)
            const texteStatut = loan.status === "actif" 
                ? `<span style="color: var(--accent-gold); font-weight: 600;">En cours (Actif)</span>` 
                : `<span style="color: #10b981; font-weight: 600;">Clôturé (Soldé)</span>`;

            row.innerHTML = `
                <td style="padding: 12px; color: var(--text-muted);">#00${loan.id}</td>
                <td style="padding: 12px; color: var(--text-main); font-weight: 600;">${loan.clientName}</td>
                <td style="padding: 12px; color: var(--text-main);">${poids.toFixed(4)} g</td>
                <td style="padding: 12px; color: var(--text-muted);">${initialUsd.toFixed(2)} $</td>
                <td style="padding: 12px; text-align: right;">${texteStatut}</td>
            `;
            statsTableBody.appendChild(row);
        });

        // FORMULE DE SUPERVISION : Masse d'or totale active × Prix actuel du gramme (API)
        const valeurReevalueeDuPortefeuille = cumulPoidsOrActif * currentPriceGram;

        // Injection des métriques finales avec mise en forme standardisée
        statTotalGold.textContent = cumulPoidsOrActif.toFixed(4);
        statTotalUsd.textContent = valeurReevalueeDuPortefeuille.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        statInitialUsd.textContent = cumulCapitalInitial.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    compilerDonneesFinancieres();
});