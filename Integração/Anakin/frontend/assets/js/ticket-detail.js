// assets/js/ticket-detail.js

const token = getAuthToken();
// Esta função deve retornar 'Administrador' ou 'Cliente'
const userRole = getUserRole();

// Elementos Globais
let currentTicketData = null;
const editModal = document.getElementById("edit-modal");
const editForm = document.getElementById("edit-ticket-form");
const timelineContainer = document.getElementById("ticket-timeline");

// Função para obter ID do ticket da URL
const getTicketIdFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
};

// ----------------------------------------------------
// FUNÇÃO DE CONFIRMAÇÃO CUSTOMIZADA
// ----------------------------------------------------
const showConfirm = (message) => {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    const msgEl = document.getElementById("confirm-message");
    const okBtn = document.getElementById("confirm-ok");
    const cancelBtn = document.getElementById("confirm-cancel");

    msgEl.textContent = message;
    modal.classList.remove("hidden");
    modal.classList.add("flex");

    const cleanUp = () => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
    };

    const onOk = () => {
      cleanUp();
      resolve(true);
    };

    const onCancel = () => {
      cleanUp();
      resolve(false);
    };

    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
  });
};

// ----------------------------------------------------
// FUNÇÕES AUXILIARES
// ----------------------------------------------------
const buildChangesSummary = (oldData, newData) => {
  const changes = [];

  const oldTitle = oldData.Ticket_Title || oldData.ticket_title;
  const newTitle = newData.title;
  if (newTitle && newTitle !== oldTitle) changes.push("Título");

  const oldDesc = oldData.Ticket_Description || oldData.ticket_description;
  const newDesc = newData.description;
  if (newDesc && newDesc !== oldDesc) changes.push("Descrição");

  const oldCategory = oldData.Ticket_Category || oldData.Ticket_category;
  const newCategory = newData.category;
  if (newCategory && newCategory !== oldCategory) changes.push("Categoria");

  const oldPriority = (
    oldData.Ticket_Priority || oldData.ticket_priority
  ).replace("Média", "Media");
  const newPriority = newData.priority.replace("Média", "Media");
  if (newPriority && newPriority !== oldPriority)
    changes.push(
      `Prioridade (de ${oldData.Ticket_Priority} para ${newData.priority})`
    );

  if (changes.length === 0) return "Nenhuma alteração significativa detectada.";
  if (changes.length <= 2) return `${changes.join(" e ")} alterado(s).`;
  return `${changes.slice(0, -1).join(", ")} e ${changes.slice(
    -1
  )} alterado(s).`;
};

// ----------------------------------------------------
// CONFIGURAÇÃO DO BOTÃO DE VOLTAR
// ----------------------------------------------------
const setupBackButton = () => {
  const backButton = document.getElementById("back-button");
  if (!backButton) return;

  backButton.href =
    userRole === "Administrador"
      ? "admin-dashboard.html"
      : "user-dashboard.html";
};

// ----------------------------------------------------
// CARREGAMENTO E RENDERIZAÇÃO DO TICKET
// ----------------------------------------------------
const loadTicketDetails = async () => {
  const ticketId = getTicketIdFromUrl();
  if (!token) return (window.location.href = "index.html");

  if (!ticketId || ticketId === "undefined" || ticketId === "null") {
    showToast("ID inválido.", "Retornando ao dashboard...", "warning");
    setTimeout(() => (window.location.href = "user-dashboard.html"), 1500);
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Erro ao parsear JSON:", responseText);
      throw new Error("Erro Servidor: Resposta Inválida.");
    }

    if (!response.ok) throw new Error(data.error || "Erro ao carregar.");

    currentTicketData = data.ticket;
    console.log("Dados do Ticket recebidos:", currentTicketData);

    renderTicketData(data.ticket);
    setupButtonsPermissions();
  } catch (error) {
    console.error("Erro detalhe:", error);
    showToast("Erro", error.message, "error");
  }
};

const setupButtonsPermissions = () => {
  const closeBtn = document.getElementById("close-ticket-btn");
  const editBtn = document.getElementById("edit-ticket-btn");
  if (!closeBtn || !editBtn || !currentTicketData) return;

  const ticketStatus =
    currentTicketData.Ticket_Status || currentTicketData.status;
  closeBtn.classList.add("hidden");
  editBtn.classList.add("hidden");

  if (ticketStatus === "Fechado") return;

  if (userRole === "Administrador") closeBtn.classList.remove("hidden");
  else {
    editBtn.classList.remove("hidden");
    editBtn.onclick = openEditModal;
  }
};

const openEditModal = () => {
  if (!currentTicketData) return;

  document.getElementById("edit-title").value =
    currentTicketData.Ticket_Title || currentTicketData.ticket_title || "";
  document.getElementById("edit-description").value =
    currentTicketData.Ticket_Description ||
    currentTicketData.ticket_description ||
    "";
  document.getElementById("edit-priority").value = (
    currentTicketData.Ticket_Priority ||
    currentTicketData.ticket_priority ||
    "Baixa"
  ).replace("Média", "Media");
  document.getElementById("edit-category").value =
    currentTicketData.Ticket_Category ||
    currentTicketData.Ticket_category ||
    "Outros";

  editModal.classList.remove("hidden");
  editModal.classList.add("flex");
};

const createTimelineItem = (
  title,
  description,
  date,
  dotColor = "bg-sith-red"
) => {
  const formattedDate = date
    ? new Date(date).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "-";
  return `
    <li class="ml-4">
      <div class="absolute w-3 h-3 ${dotColor} rounded-full mt-1.5 -left-1.5 border border-sith-border/50 shadow-sith-glow"></div>
      <time class="mb-1 text-[10px] font-normal leading-none text-slate-400">${formattedDate}</time>
      <h4 class="text-sm font-semibold text-slate-50">${title}</h4>
      <p class="text-slate-400 text-[11px]">${description}</p>
    </li>
  `;
};

const renderTimeline = (ticket) => {
  if (!timelineContainer) return;

  const created = new Date(ticket.created_at || ticket.Created_At);
  const updatedRaw = ticket.updated_at || ticket.Updated_At;
  const updated = updatedRaw ? new Date(updatedRaw) : null;
  const status = ticket.Ticket_Status || ticket.status || "Aberto";

  let events = [];
  events.push({
    title: "Chamado Aberto",
    description: "O ticket foi registrado no sistema.",
    date: created,
    dotColor: "bg-green-600 shadow-green-900/50",
  });

  if (
    updated &&
    !isNaN(updated.getTime()) &&
    updated.getTime() > created.getTime() &&
    status !== "Fechado"
  ) {
    const summaryKey = `ticket_edit_summary_${ticket.ID_Ticket}`;
    let description =
      localStorage.getItem(summaryKey) ||
      "Os detalhes do chamado foram alterados.";
    events.push({
      title: "Ticket Editado",
      description,
      date: updated,
      dotColor: "bg-blue-600 shadow-blue-900/50",
    });
    localStorage.removeItem(summaryKey);
  }

  if (status === "Fechado") {
    const closedDate = updated || new Date();
    events.push({
      title: "Chamado Fechado",
      description: "Status alterado para Fechado.",
      date: closedDate,
      dotColor: "bg-sith-red shadow-sith-red-dark/50",
    });
  }

  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  timelineContainer.innerHTML = events
    .map((e) => createTimelineItem(e.title, e.description, e.date, e.dotColor))
    .join("");
};

const renderTicketData = (ticket) => {
  if (!ticket) return;

  const id = ticket.ID_Ticket || ticket.id_ticket || ticket.id;
  const title = ticket.Ticket_Title || ticket.ticket_title || "Sem Título";
  const desc = ticket.Ticket_Description || ticket.ticket_description || "";
  const category = ticket.Ticket_Category || ticket.Ticket_category || "-";
  const status = ticket.Ticket_Status || ticket.status || "Aberto";
  const priority = ticket.Ticket_Priority || ticket.ticket_priority || "Baixa";
  const ownerId = ticket.ID_User_Requesting;
  const created = ticket.created_at || ticket.Created_At;
  const ownerName = ticket.user_name || `ID #${ownerId}`;

  document.getElementById("ticket-title").textContent = `Chamado #${
    id || "?"
  } - ${title}`;
  document.getElementById("ticket-description").textContent = desc;
  document.getElementById("ticket-category").textContent = category;
  document.getElementById("ticket-owner").textContent = ownerName;

  const statusEl = document.getElementById("ticket-status");
  if (statusEl) {
    statusEl.textContent = status;
    statusEl.className = "px-3 py-1 rounded-full text-xs font-medium border";
    if (status === "Aberto")
      statusEl.classList.add(
        "bg-yellow-600/50",
        "text-yellow-300",
        "border-yellow-700"
      );
    else if (status === "Fechado")
      statusEl.classList.add(
        "bg-slate-700/50",
        "text-slate-400",
        "border-slate-700"
      );
    else
      statusEl.classList.add(
        "bg-blue-600/50",
        "text-blue-300",
        "border-blue-700"
      );
  }

  const priorityEl = document.getElementById("ticket-priority");
  if (priorityEl) {
    priorityEl.textContent = priority;
    priorityEl.className = "px-3 py-1 rounded-full text-xs font-medium border";
    if (["Alta", "Crítica"].includes(priority))
      priorityEl.classList.add(
        "bg-red-900/50",
        "text-red-300",
        "border-red-700"
      );
    else if (["Média", "Media"].includes(priority))
      priorityEl.classList.add(
        "bg-yellow-900/50",
        "text-yellow-400",
        "border-yellow-700"
      );
    else
      priorityEl.classList.add(
        "bg-blue-900/50",
        "text-blue-400",
        "border-blue-700"
      );
  }

  renderTimeline(ticket);
};

// ----------------------------------------------------
// INICIALIZAÇÃO E LISTENERS
// ----------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("ticket-title")) loadTicketDetails();
  setupBackButton();

  const cancelEditBtn = document.getElementById("cancel-edit-btn");
  if (cancelEditBtn)
    cancelEditBtn.addEventListener("click", () => {
      editModal.classList.add("hidden");
      editModal.classList.remove("flex");
    });

  if (editForm) {
    editForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ticketId = getTicketIdFromUrl();

      const updatedData = {
        title: document.getElementById("edit-title").value,
        description: document.getElementById("edit-description").value,
        priority: document.getElementById("edit-priority").value,
        category: document.getElementById("edit-category").value,
      };

      const changesSummary = buildChangesSummary(
        currentTicketData,
        updatedData
      );
      const summaryKey = `ticket_edit_summary_${ticketId}`;

      showToast("Salvando", "Atualizando chamado...", "info");

      try {
        const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updatedData),
        });

        if (response.ok) {
          if (changesSummary !== "Nenhuma alteração significativa detectada.")
            localStorage.setItem(summaryKey, changesSummary);
          showToast("Sucesso", "Chamado atualizado!", "success");
          editModal.classList.add("hidden");
          editModal.classList.remove("flex");
          loadTicketDetails();
        } else {
          const err = await response.json();
          throw new Error(err.error || "Erro ao atualizar.");
        }
      } catch (error) {
        console.error(error);
        showToast("Erro", error.message, "error");
      }
    });
  }

  const closeBtn = document.getElementById("close-ticket-btn");
  if (closeBtn) {
    closeBtn.addEventListener("click", async () => {
      const confirmed = await showConfirm(
        "Tem certeza que deseja fechar este chamado? Esta ação é irreversível."
      );
      if (!confirmed) return;

      const ticketId = getTicketIdFromUrl();
      showToast("Processando", "Encerrando chamado...", "info");
      closeBtn.disabled = true;

      try {
        const response = await fetch(
          `${API_BASE_URL}/tickets/${ticketId}/close`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await response.json();
        if (response.ok) {
          showToast(
            "Fechado",
            "O chamado foi encerrado com sucesso.",
            "success"
          );
          loadTicketDetails();
        } else
          throw new Error(data.error || "Não foi possível fechar o chamado.");
      } catch (e) {
        console.error("Erro ao fechar ticket:", e);
        showToast(
          "Erro",
          e.message || "Erro de conexão ao fechar ticket.",
          "error"
        );
      } finally {
        closeBtn.disabled = false;
      }
    });
  }
});
