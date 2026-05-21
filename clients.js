document.addEventListener("DOMContentLoaded", () => {
    // Barrière de sécurité : Vérification de la session de l'agent
    const isAuth = localStorage.getItem("tudjenge_is_auth");
    if (isAuth !== "true") {
        window.location.href = "index.html";
        return;
    }

    const clientForm = document.getElementById("client-form");
    const tableBody = document.getElementById("clients-table-body");

    // Récupération de la liste des clients ou initialisation d'un tableau vide propre
    let clients = JSON.parse(localStorage.getItem("tudjenge_clients")) || [];

    // Fonction d'affichage du tableau épuré
    function rafraichirTableauClients() {
        tableBody.innerHTML = "";

        if (clients.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="4" style="padding: 20px; text-align: center; color: var(--text-muted); font-style: italic;">Aucun client enregistré pour le moment.</td></tr>`;
            return;
        }

        clients.forEach(client => {
            const row = document.createElement("tr");
            row.style.borderBottom = "1px solid var(--border-color)";
            row.className = "animate-fade-in";
            
            row.innerHTML = `
                <td style="padding: 12px; color: var(--text-muted); font-size: 0.9rem;">#${client.id}</td>
                <td style="padding: 12px; color: var(--text-main); font-weight: 600;">${client.nom}</td>
                <td style="padding: 12px; color: var(--text-muted);">${client.telephone}</td>
                <td style="padding: 12px; text-align: right;">
                    <button class="btn btn-primary" onclick="ouvrirModuleOctroi(${client.id}, '${encodeURIComponent(client.nom)}')" style="padding: 6px 12px; font-size: 0.8rem; background-color: var(--accent-blue);">
                        Initier Crédit
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Capture de l'enregistrement du formulaire KYC
    clientForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const nom = document.getElementById("client-name").value.trim();
        const telephone = document.getElementById("client-phone").value.trim();

        // Calcul propre de l'ID incrémental
        const nouvelId = clients.length > 0 ? Math.max(...clients.map(c => c.id)) + 1 : 1;

        const nouveauClient = {
            id: nouvelId,
            nom: nom,
            telephone: telephone
        };

        // Ajout et sauvegarde immuable dans le navigateur
        clients.push(nouveauClient);
        localStorage.setItem("tudjenge_clients", JSON.stringify(clients));
        
        clientForm.reset();
        rafraichirTableauClients();
    });

    // Fonction globale de transfert vers la page d'octroi avec paramètres sécurisés
    window.ouvrirModuleOctroi = (id, name) => {
        window.location.href = `octroi.html?clientId=${id}&clientName=${name}`;
    };

    // Chargement initial des données à l'ouverture de l'écran
    rafraichirTableauClients();
});