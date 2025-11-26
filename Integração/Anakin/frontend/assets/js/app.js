// assets/js/app.js

// 🚨 IMPORTANTE: Mude esta URL para o endereço real do seu Back-end/API
const API_BASE_URL = "http://localhost:3000/api";
window.API_BASE_URL = API_BASE_URL;

const getAuthToken = () => localStorage.getItem("token");
window.getAuthToken = getAuthToken;

const getUserRole = () => localStorage.getItem("userRole");
window.getUserRole = getUserRole;

const getUserEmail = () => localStorage.getItem("userEmail");
window.getUserEmail = getUserEmail;

/**
 * Cria e exibe uma notificação pop-up (Toast).
 */
const showToast = (title, message, type = "info") => {
  const container = document.getElementById("toast-container");
  if (!container) return;

  let bgColor, icon;
  switch (type) {
    case "success":
      bgColor = "bg-green-700 shadow-green-700/50";
      icon = "✓";
      break;
    case "error":
      bgColor = "bg-sith-red shadow-sith-red/50";
      icon = "✕";
      break;
    case "warning":
      bgColor = "bg-yellow-700 shadow-yellow-700/50";
      icon = "!";
      break;
    default:
      bgColor = "bg-blue-700 shadow-blue-700/50";
      icon = "i";
  }

  const toast = document.createElement("div");
  toast.className = `p-4 rounded-lg shadow-xl text-white ${bgColor} flex items-start space-x-3 transition-opacity duration-300 animate-sith-fade-in`;
  toast.innerHTML = `
        <span class="text-xl font-bold">${icon}</span>
        <div>
            <p class="font-semibold">${title}</p>
            <p class="text-sm opacity-90">${message}</p>
        </div>
    `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
};
window.showToast = showToast;

/**
 * Verifica Autenticação e Autorização e gerencia redirecionamentos.
 */
const checkAuth = (requiredRole) => {
  const token = getAuthToken();
  const role = getUserRole();
  const currentPage = document.body.dataset.page;

  const normalizedRole = role ? role.toLowerCase() : "";
  const normalizedRequired = requiredRole
    ? requiredRole.toLowerCase()
    : "qualquer";

  // 1. SEM TOKEN (Redirecionamento para Login)
  if (!token) {
    if (
      currentPage !== "login" &&
      currentPage !== "register" &&
      currentPage !== "home"
    ) {
      showToast("Acesso Negado", "Faça login para continuar.", "warning");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 500);
    }
    return false;
  }

  // 2. JÁ LOGADO (Tentando acessar Login/Registro) - Redirecionamento
  if (currentPage === "login" || currentPage === "register") {
    setTimeout(() => {
      if (normalizedRole === "administrador") {
        window.location.href = "admin-dashboard.html";
      } else {
        window.location.href = "user-dashboard.html";
      }
    }, 100);
    return false;
  }

  // 3. VERIFICAÇÃO DE AUTORIZAÇÃO (Proteção da Rota Admin)
  if (
    normalizedRequired === "administrador" &&
    normalizedRole !== "administrador"
  ) {
    showToast(
      "Acesso Restrito",
      "Você não tem permissão de Administrador.",
      "error"
    );
    setTimeout(() => {
      window.location.href = "user-dashboard.html";
    }, 500);
    return false;
  }

  return true;
};
window.checkAuth = checkAuth;

document.addEventListener("DOMContentLoaded", () => {
  // 1. Executa a checagem de autenticação para as páginas
  const pageElement = document.body.dataset.page;
  if (pageElement === "admin-dashboard") {
    checkAuth("Administrador");
  } else if (
    pageElement === "user-dashboard" ||
    pageElement === "ticket-detail"
  ) {
    checkAuth("Qualquer");
  }

  // 2. Lógica para exibir o e-mail
  const userEmailDisplay = document.getElementById("user-email-display");
  const userEmail = getUserEmail();
  if (userEmailDisplay && userEmail) {
    userEmailDisplay.textContent = userEmail;
    userEmailDisplay.classList.remove("hidden"); // Certifica que está visível
  }

  // 3. Lógica de Logout para os dashboards
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      localStorage.clear();
      showToast("Sessão Encerrada", "Você saiu do sistema.", "info");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 500);
    });
  }
});
