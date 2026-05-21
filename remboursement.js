document.addEventListener("DOMContentLoaded", () => {
    // Barrière de sécurité : Vérification de la session
    const isAuth = localStorage.getItem("tudjenge_is_auth");
    if (isAuth !== "true") {
        window.location.href = "index.html";
        return;
    }

    const loansTableBody = document.getElementById("loans-table-body");
    const repaymentBox = document.getElementById("repayment-box");
    
    const repClientName = document.getElementById("rep-client-name");
    const repGoldWeight = document.getElementById("rep-gold-weight");
    const repInitialUsd = document.getElementById("rep-initial-usd");
    const finalRepaymentUsd = document.getElementById("final-repayment-usd");
    
    const currentOunceRateDisplay = document.getElementById("current-ounce-rate");
    const currentGramRateDisplay = document.getElementById("current-gram-rate");

    // Extraction des taux financiers synchronisés par la GoldAPI
    const currentPriceOunce = parseFloat(localStorage.getItem("current_gold_price_ounce")) || 2000.00;
    const currentPriceGram = parseFloat(localStorage.getItem("current_gold_price_gram")) || 64.3041;

    // Affichage direct du cours de l'Oracle sur l'écran de caisse
    currentOunceRateDisplay.textContent = currentPriceOunce.toLocaleString('en-US') + " $";
    currentGramRateDisplay.textContent = currentPriceGram.toFixed(2) + " $";

    let loans = JSON.parse(localStorage.getItem("tudjenge_loans")) || [];
    let selectedLoanId = null;

    // Affichage des engagements actifs uniquement
    function chargerDossiersActifs() {
        loansTableBody.innerHTML = "";
        const actifs = loans.filter(l => l.status === "actif");

        if (actifs.length === 0) {
            loansTableBody.innerHTML = `<tr><td colspan="3" style="padding: 20px; text-align: center; color: var(--text-muted); font-style: italic;">Aucun engagement actif à solder.</td></tr>`;
            return;
        }

        actifs.forEach(loan => {
            const row = document.createElement("tr");
            row.style.borderBottom = "1px solid var(--border-color)";
            row.className = "animate-fade-in";
            
            row.innerHTML = `
                <td style="padding: 12px; color: var(--text-main); font-weight: 600;">${loan.clientName}</td>
                <td style="padding: 12px; color: var(--accent-gold); font-weight: 600;">${loan.goldWeightGrams} g</td>
                <td style="padding: 12px; text-align: right;">
                    <button class="btn btn-primary" onclick="initierCalculSortie(${loan.id})" style="padding: 6px 12px; font-size: 0.8rem; background-color: var(--accent-gold); color: #000;">
                        Évaluer Sortie
                    </button>
                </td>
            `;
            loansTableBody.appendChild(row);
        });
    }

    // Déclenchement de la formule d'indexation inverse à l'instant T de l'Oracle
    window.initierCalculSortie = (loanId) => {
        const loan = loans.find(l => l.id === loanId);
        if (!loan) return;

        selectedLoanId = loanId;

        repClientName.textContent = loan.clientName;
        repGoldWeight.textContent = loan.goldWeightGrams;
        repInitialUsd.textContent = loan.amountUsdAtGrant.toFixed(2);

        // FORMULE FINTECH DE SORTIE RÉÉVALUÉE :
        // Montant à restituer = Poids d'or fixé à la signature * Prix actuel du gramme (API)
        const poidsOr = parseFloat(loan.goldWeightGrams);
        const calculSortieUSD = poidsOr * currentPriceGram;

        // Affichage strict avec précision financière à deux décimales
        finalRepaymentUsd.textContent = calculSortieUSD.toFixed(2);

        // Affichage fluide du panneau de validation
        repaymentBox.classList.remove("hidden");
    };

    window.fermerPanneauRemboursement = () => {
        repaymentBox.classList.add("hidden");
        selectedLoanId = null;
    };

    // Clôture et archivage comptable du dossier
    document.getElementById("btn-valider-remboursement").addEventListener("click", () => {
        if (selectedLoanId === null) return;

        // Transition du statut vers l'état 'solde' (Conforme aux spécifications SGBD SQL)
        loans = loans.map(l => {
            if (l.id === selectedLoanId) {
                return { ...l, status: "solde" };
            }
            return l;
        });

        localStorage.setItem("tudjenge_loans", JSON.stringify(loans));
        
        alert("Transaction validée. L'engagement Or est clôturé avec succès.");
        fermerPanneauRemboursement();
        chargerDossiersActifs();
    });

    chargerDossiersActifs();
});