// --- VARIÁVEIS GLOBAIS DE DADOS E DOM ---
let allTicketsData = [];

const tableBody = document.getElementById("tickets-table-body");
const usersTableBody = document.getElementById("users-table-body");
const newUserForm = document.getElementById("new-user-form");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");

const confirmDeleteModal = document.getElementById("confirm-delete-modal");
const confirmDeleteText = document.getElementById("confirm-delete-text");
const cancelDeleteBtn = document.getElementById("cancel-delete-btn");
const confirmDeleteBtn = document.getElementById("confirm-delete-btn");

let userToDelete = null;
let deleteButtonReference = null;

// CONSTANTE PARA LIMPEZA DE CLASSES
const DYNAMIC_PRIORITY_CLASSES = [
  "bg-sith-red/50",
  "text-sith-red-soft",
  "shadow-sith-glow/30",
  "border-sith-red",
  "bg-yellow-700/50",
  "text-yellow-300",
  "border-yellow-700",
  "bg-green-700/50",
  "text-green-300",
  "border-green-700",
];

// --- Funções Auxiliares de Estilo ---
const getStatusClasses = (status) => {
  switch (status) {
    case "Aberto":
      return "bg-yellow-600/50 text-yellow-300 border-yellow-700/80";
    case "Fechado":
      return "bg-slate-700/50 text-slate-400 border-slate-700/80";
    default:
      return "bg-blue-600/50 text-blue-300 border-blue-700/80";
  }
};

const getPriorityClasses = (priority) => {
  const p = (priority || "").toLowerCase().replace("média", "media");
  if (p === "alta")
    return "bg-sith-red/50 text-sith-red-soft shadow-sith-glow/30 border-sith-red";
  else if (p === "media")
    return "bg-yellow-700/50 text-yellow-300 border-yellow-700";
  else return "bg-green-700/50 text-green-300 border-green-700";
};

// --- Funções de Renderização ---
const createTicketRow = (ticket) => {
  const id = ticket.ID_Ticket || ticket.id_ticket;
  const title = ticket.Ticket_Title || ticket.title || "N/A";
  const requester = ticket.user_name || "Desconhecido";
  const status = ticket.Ticket_Status || ticket.status || "Aberto";
  const priority = ticket.Ticket_Priority || ticket.priority || "Baixa";
  const createdAt = ticket.created_at
    ? new Date(ticket.created_at).toLocaleDateString("pt-BR")
    : "-";

  const statusClasses = getStatusClasses(status);
  const priorityClasses = getPriorityClasses(priority);

  const cleanPriorityClasses = (p) =>
    getPriorityClasses(p)
      .split(" ")
      .filter((cls) => !cls.startsWith("bg-") && !cls.startsWith("shadow-"))
      .join(" ");
  const altaClasses = cleanPriorityClasses("Alta");
  const mediaClasses = cleanPriorityClasses("Media");
  const baixaClasses = cleanPriorityClasses("Baixa");

  return `
    <tr class="hover:bg-black/20 cursor-pointer transition duration-150" data-ticket-id="${id}">
        <td class="py-2 px-3">${id}</td> 
        <td class="py-2 px-3"><a href="ticket-detail.html?id=${id}" class="hover:text-sith-red-soft transition">${title}</a></td>
        <td class="py-2 px-3 text-slate-400 text-[10px]">${requester}</td> 
        <td class="py-2 px-3"><span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusClasses}">${status}</span></td>
        <td class=" px-3">
            <select data-id="${id}" class="priority-select text-center rounded-full text-[10px] font-medium border outline-none p-0.5 bg-sith-panel ${priorityClasses}" style="padding-right: 1.5rem;"> 
                <option class="bg-sith-panel ${altaClasses}" value="Alta" ${
    priority === "Alta" ? "selected" : ""
  }>Alta</option>
                <option class="bg-sith-panel ${mediaClasses}" value="Media" ${
    priority === "Media" || priority === "Média" ? "selected" : ""
  }>Média</option>
                <option class="bg-sith-panel ${baixaClasses}" value="Baixa" ${
    priority === "Baixa" ? "selected" : ""
  }>Baixa</option>
            </select>
        </td>
        <td class="py-0.5 px-3 text-slate-400">${createdAt}</td>
    </tr>`;
};

const createUserRow = (user) => {
  const id = user.user_id || user.ID_User;
  const email = user.user_email || user.User_Email || "N/A";
  const role = user.user_role || user.User_Role || "Cliente";

  const isAdmin = role === "Administrador";
  const roleSelectClass = isAdmin
    ? "text-sith-red-soft border-sith-red/50 shadow-sith-glow/20"
    : "text-slate-300 border-slate-600";

  if (!id) return "";

  return `
<tr class="user-row border-b border-sith-border/50 hover:bg-black/20 transition text-[11px] align-middle">
<td class="py-1 px-2 text-slate-300 truncate">${email}</td>
<td class="py-1 px-2">
  <select data-id="${id}" class="role-select text-center rounded-lg text-[10px] font-medium border outline-none px-2 py-1 bg-sith-panel min-w-[120px] ${roleSelectClass}">
    <option value="Cliente" class="bg-sith-panel text-slate-300" ${
      role === "Cliente" ? "selected" : ""
    }>Cliente</option>
    <option value="Administrador" class="bg-sith-panel text-sith-red-soft font-bold" ${
      role === "Administrador" ? "selected" : ""
    }>Admin</option>
  </select>
</td>
<td class="py-1 px-2 text-right w-24">
  <button data-id="${id}" class="delete-user-btn text-[10px] transition disabled:opacity-50 text-sith-red-dark hover:text-sith-red-soft hover:underline whitespace-nowrap rounded-full px-3 py-1 bg-sith-red/10 hover:bg-sith-red/20">
    Excluir
  </button>
</td>
</tr>`;
};

const renderTickets = (tickets) => {
  if (!tableBody) return;
  if (tickets.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="6" class="text-center py-4 text-slate-400">Nenhum chamado encontrado.</td></tr>';
    return;
  }
  tableBody.innerHTML = tickets.map(createTicketRow).join("");
  tableBody
    .querySelectorAll(".priority-select")
    .forEach((select) =>
      select.addEventListener("change", handlePriorityChange)
    );
};

const renderUsers = (users) => {
  if (!usersTableBody) return;
  const currentAdminEmail = localStorage.getItem("userEmail");

  const filteredUsers = users.filter((user) => {
    const email = user.user_email || user.User_Email;
    return email !== currentAdminEmail;
  });

  if (filteredUsers.length === 0) {
    usersTableBody.innerHTML =
      '<tr><td colspan="3" class="text-center py-2 text-slate-400">Nenhum outro agente cadastrado.</td></tr>';
    return;
  }

  usersTableBody.innerHTML = filteredUsers.map(createUserRow).join("");

  // --- LISTENERS ---
  usersTableBody
    .querySelectorAll(".delete-user-btn")
    .forEach((button) => button.addEventListener("click", openDeleteModal));
  usersTableBody
    .querySelectorAll(".role-select")
    .forEach((select) =>
      select.addEventListener("change", handleUserRoleChange)
    );
};

// --- FILTROS ---
const applyFilters = () => {
  const statusFilterValue = filterStatus ? filterStatus.value : "all";
  const priorityFilterValue = filterPriority ? filterPriority.value : "all";
  let filteredTickets = allTicketsData;

  if (statusFilterValue !== "all") {
    filteredTickets = filteredTickets.filter(
      (ticket) => (ticket.Ticket_Status || ticket.status) === statusFilterValue
    );
  }
  if (priorityFilterValue !== "all") {
    const normalizedPriorityFilter = priorityFilterValue.replace(
      "Media",
      "Média"
    );
    filteredTickets = filteredTickets.filter((ticket) => {
      const ticketPriority = (
        ticket.Ticket_Priority ||
        ticket.priority ||
        "Baixa"
      ).replace("Media", "Média");
      return ticketPriority === normalizedPriorityFilter;
    });
  }
  renderTickets(filteredTickets);
};

// --- EVENT HANDLERS ---

// 1. Mudar Prioridade Ticket
const handlePriorityChange = async (event) => {
  const auth_token = getAuthToken();
  const select = event.target;
  const ticketId = select.dataset.id;
  const newPriority = select.value;

  showToast("Salvando", "Atualizando prioridade...", "info");
  select.disabled = true;
  try {
    const response = await fetch(
      `${API_BASE_URL}/admin/ticket/${ticketId}/priority`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth_token}`,
        },
        body: JSON.stringify({ priority: newPriority }),
      }
    );

    let data;
    try {
      data = await response.json();
    } catch (e) {
      data = { erro: "Resposta de erro desconhecida do servidor." };
    }

    if (!response.ok)
      throw new Error(data.erro || "Falha ao atualizar prioridade.");

    DYNAMIC_PRIORITY_CLASSES.forEach((cls) => select.classList.remove(cls));
    const newClasses = getPriorityClasses(newPriority).split(" ");
    newClasses.forEach((cls) => select.classList.add(cls));

    showToast("Sucesso", `Prioridade atualizada.`, "success");
  } catch (error) {
    showToast("Erro", error.message, "error");
    loadAdminData();
  } finally {
    select.disabled = false;
  }
};

// 2. Mudar Permissão Usuário
const handleUserRoleChange = async (event) => {
  const auth_token = getAuthToken();
  const select = event.target;
  const userId = select.dataset.id;
  const newRole = select.value;

  select.disabled = true;
  showToast("Atualizando", `Alterando permissão...`, "info");

  try {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/role`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth_token}`,
      },
      body: JSON.stringify({ role: newRole }),
    });

    const data = await response.json();
    if (!response.ok)
      throw new Error(data.erro || "Falha ao alterar permissão.");

    if (newRole === "Administrador") {
      select.classList.remove("text-slate-300", "border-slate-600");
      select.classList.add(
        "text-sith-red-soft",
        "border-sith-red/50",
        "shadow-sith-glow/20"
      );
    } else {
      select.classList.remove(
        "text-sith-red-soft",
        "border-sith-red/50",
        "shadow-sith-glow/20"
      );
      select.classList.add("text-slate-300", "border-slate-600");
    }
    showToast("Sucesso", "Permissão atualizada!", "success");
  } catch (error) {
    showToast("Erro", error.message, "error");
    loadAdminData();
  } finally {
    select.disabled = false;
  }
};

// 3. Criar Novo Usuário
const handleNewUserSubmit = async (event) => {
  event.preventDefault();
  const newUser = {
    user_name: document.getElementById("new-user-name").value,
    user_email: document.getElementById("new-user-email").value,
    user_password: document.getElementById("new-user-password").value,
    user_role:
      document.getElementById("new-user-role").value === "admin"
        ? "Administrador"
        : "Cliente",
  };

  if (newUser.user_password.length < 6)
    return showToast("Erro", "Senha muito curta.", "warning");

  try {
    const response = await fetch(`${API_BASE_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Falha ao registrar.");

    event.target.reset();
    showToast("Sucesso", "Usuário registrado.", "success");
    loadAdminData();
  } catch (error) {
    showToast("Erro", error.message, "error");
  }
};

// --- DELEÇÃO DE USUÁRIO COM MODAL ---
const openDeleteModal = (event) => {
  userToDelete = event.target.dataset.id;
  deleteButtonReference = event.target;
  const email = event.target.closest("tr").querySelector("td").textContent;
  confirmDeleteText.textContent = `Deseja realmente excluir o usuário "${email}"?`;
  confirmDeleteModal.classList.remove("hidden");
};

const closeDeleteModal = () => {
  confirmDeleteModal.classList.add("hidden");
  userToDelete = null;
  deleteButtonReference = null;
};

const confirmDeleteUser = async () => {
  if (!userToDelete || !deleteButtonReference) return;
  const auth_token = getAuthToken();
  deleteButtonReference.disabled = true;
  showToast("Excluindo", "Deletando usuário...", "info");

  try {
    const response = await fetch(
      `${API_BASE_URL}/admin/users/${userToDelete}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${auth_token}` },
      }
    );

    let data;
    try {
      data = await response.json();
    } catch (e) {
      data = { erro: "Resposta de erro desconhecida do servidor." };
    }

    if (!response.ok) throw new Error(data.erro || "Falha ao deletar.");

    showToast("Sucesso", "Usuário excluído.", "success");
    loadAdminData();
  } catch (error) {
    showToast("Erro", error.message, "error");
    deleteButtonReference.disabled = false;
  } finally {
    closeDeleteModal();
  }
};

// --- EVENT LISTENERS MODAL ---
cancelDeleteBtn?.addEventListener("click", closeDeleteModal);
confirmDeleteBtn?.addEventListener("click", confirmDeleteUser);

// --- LOAD DATA ---
const loadAdminData = async () => {
  const auth_token = getAuthToken();
  if (tableBody)
    tableBody.innerHTML =
      '<tr><td colspan="6" class="text-center py-4 text-slate-400 animate-pulse">Carregando...</td></tr>';
  if (usersTableBody)
    usersTableBody.innerHTML =
      '<tr><td colspan="3" class="text-center py-2 text-slate-400 animate-pulse">Carregando...</td></tr>';

  try {
    const response = await fetch(`${API_BASE_URL}/admin/dashboard/data`, {
      headers: { Authorization: `Bearer ${auth_token}` },
    });

    if (response.status === 403) {
      showToast("Acesso Negado", "Redirecionando...", "error");
      setTimeout(() => (window.location.href = "user-dashboard.html"), 1000);
      return;
    }
    if (!response.ok) throw new Error("Falha ao carregar.");

    const data = await response.json();
    allTicketsData = data.tickets || [];
    applyFilters();
    renderUsers(data.users || []);
  } catch (error) {
    if (tableBody)
      tableBody.innerHTML =
        '<tr><td colspan="6" class="text-center py-4 text-sith-red">Erro na API.</td></tr>';
  }
};

// --- INICIALIZAÇÃO ---
document.addEventListener("DOMContentLoaded", () => {
  const userEmail = localStorage.getItem("userEmail");
  const userEmailDisplay = document.getElementById("user-email-display");
  if (userEmailDisplay && userEmail) {
    userEmailDisplay.textContent = userEmail;
    userEmailDisplay.classList.remove("hidden");
  }

  loadAdminData();

  newUserForm?.addEventListener("submit", handleNewUserSubmit);
  filterStatus?.addEventListener("change", applyFilters);
  filterPriority?.addEventListener("change", applyFilters);

  document.getElementById("logout-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = "index.html";
  });
});
