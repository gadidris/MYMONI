document.addEventListener("DOMContentLoaded", () => {
    const registerForm = document.getElementById("register-form");

    registerForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const agentName = document.getElementById("agent-name").value.trim();
        const agentId = document.getElementById("agent-id").value.trim();
        const apiKey = document.getElementById("gold-api-key").value.trim();

        // Sécurité Fintech élémentaire : validation de la clé
        if (apiKey.length < 10) {
            alert("Erreur : La clé GoldAPI saisie semble invalide ou trop courte.");
            return;
        }

        // Sauvegarde de l'environnement de travail de l'agent
        localStorage.setItem("tudjenge_agent_name", agentName);
        localStorage.setItem("tudjenge_agent_id", agentId);
        localStorage.setItem("tudjenge_api_key", apiKey);
        localStorage.setItem("tudjenge_is_auth", "true");

        // Redirection instantanée et fluide vers le cœur de la gestion de l'application
        window.location.href = "dashboard.html";
    });
});