document.addEventListener("DOMContentLoaded", () => {
    // Barrière de sécurité : Vérification de la session
    const isAuth = localStorage.getItem("tudjenge_is_auth");
    if (isAuth !== "true") {
        window.location.href = "index.html";
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const clientId = urlParams.get("clientId");
    const clientName = decodeURIComponent(urlParams.get("clientName") || "");

    const clientDisplay = document.getElementById("target-client-name");
    const loanAmountInput = document.getElementById("loan-amount");
    const goldWeightResult = document.getElementById("gold-weight-result");
    
    const ounceDisplay = document.getElementById("current-ounce-display");
    const gramDisplay = document.getElementById("current-gram-display");
    const loanForm = document.getElementById("loan-form");

    // Extraction des taux réels fournis par l'API Or
    const currentPriceOunce = parseFloat(localStorage.getItem("current_gold_price_ounce")) || 2000.00;
    const currentPriceGram = parseFloat(localStorage.getItem("current_gold_price_gram")) || 64.3041;

    // Affichage des taux boursiers de l'API sur le formulaire
    ounceDisplay.textContent = currentPriceOunce.toLocaleString('en-US') + " $";
    gramDisplay.textContent = currentPriceGram.toFixed(2) + " $";

    // Validation du dossier client transmis
    if (clientId && clientName) {
        clientDisplay.textContent = clientName;
    } else {
        alert("Erreur de routage : Aucun client valide n'a été transmis au module.");
        window.location.href = "clients.html";
        return;
    }

    // CALCUL EN DIRECT : Interception de la saisie clavier de l'agent
    loanAmountInput.addEventListener("input", () => {
        const montant = parseFloat(loanAmountInput.value);
        
        if (!isNaN(montant) && montant > 0) {
            // Formule métier stricte : Montant / Prix du gramme
            const poidsCalcule = montant / currentPriceGram;
            // Respect de la précision sur 4 décimales (équivalent DECIMAL(10,4))
            goldWeightResult.textContent = poidsCalcule.toFixed(4);
        } else {
            goldWeightResult.textContent = "0.0000";
        }
    });

    // Enregistrement de l'obligation financière indexée
    loanForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const montant = parseFloat(loanAmountInput.value);
        const poidsFinal = montant / currentPriceGram;

        let loans = JSON.parse(localStorage.getItem("tudjenge_loans")) || [];

        // Création de l'objet prêt conforme à la structure SQL
        const nouveauPret = {
            id: loans.length + 1,
            clientId: parseInt(clientId),
            clientName: clientName,
            amountUsdAtGrant: montant,
            goldWeightGrams: poidsFinal.toFixed(4), // LA DETTE RÉELLE IMMEUBLE
            status: "actif",
            date: new Date().toLocaleDateString('fr-FR')
        };

        loans.push(nouveauPret);
        localStorage.setItem("tudjenge_loans", JSON.stringify(loans));

        alert(`Opération réussie. La dette de ${clientName} est verrouillée à ${poidsFinal.toFixed(4)} g d'Or.`);
        window.location.href = "dashboard.html";
    });
});