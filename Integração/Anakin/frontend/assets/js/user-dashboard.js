const auth_token = getAuthToken();
const ticketsContainer = document.getElementById("tickets-container");
const loadingText = document.getElementById("loading-tickets");
const newTicketModal = document.getElementById("new-ticket-modal");
const newTicketForm = document.getElementById("new-ticket-form");

// ✅ NOVOS ELEMENTOS DO CHATBOT
const chatbotModal = document.getElementById("chatbot-modal");
const chatbotForm = document.getElementById("chatbot-form");
const chatbotInput = document.getElementById("chatbot-input");
const chatbotResponseText = document.getElementById("chatbot-response-text");

// ----------------------------------------------------
// 1. Funções de Renderização
// ----------------------------------------------------

const createTicketCard = (ticket) => {
  // Mapeamento robusto dos dados do Banco de Dados
  const ticketId = ticket.ID_Ticket || ticket.id_ticket || ticket.id;
  const ticketTitle =
    ticket.Ticket_Title || ticket.ticket_title || ticket.title || "Sem Título";
  const ticketDescription =
    ticket.Ticket_Description ||
    ticket.ticket_description ||
    ticket.description ||
    "Sem descrição";
  const ticketCategory =
    ticket.Ticket_Category || ticket.Ticket_category || ticket.category || "-";
  const ticketDate = ticket.created_at || ticket.Ticket_Date; // Status e Prioridade

  const statusRaw = ticket.Ticket_Status || ticket.status || "Aberto";

  if (!ticketId) return ""; // Cores do Status

  let statusColor;
  switch (statusRaw) {
    case "Aberto":
      statusColor = "bg-yellow-600/50 text-yellow-300 border-yellow-700/80";
      break;
    case "Fechado":
      statusColor = "bg-slate-700/50 text-slate-400 border-slate-700/80";
      break;
    case "Resolvido":
      statusColor = "bg-green-600/50 text-green-300 border-green-700/80";
      break;
    default:
      statusColor = "bg-blue-600/50 text-blue-300 border-blue-700/80";
  }

  return `
<a href="ticket-detail.html?id=${ticketId}" class="block group">
<div class="rounded-xl border border-sith-border/80 bg-sith-panel p-4 shadow-xl shadow-sith-red-dark/10 group-hover:border-sith-red/50 transition transform group-hover:scale-[1.01] group-hover:shadow-sith-glow/10 animate-sith-fade-in">
<div class="flex items-center justify-between mb-2">
<span class="text-xs font-medium ${statusColor} px-2 py-0.5 rounded-full border">${statusRaw}</span>
<span class="text-xs text-slate-500 font-mono">#${ticketId}</span>
 </div>
 <h3 class="text-md font-semibold text-slate-100 mb-1 truncate group-hover:text-sith-red-soft transition-colors">${ticketTitle}</h3>
<p class="text-sm text-slate-400 line-clamp-2">${ticketDescription}</p>
<div class="mt-3 text-xs text-slate-500 flex justify-between items-center border-t border-sith-border/50 pt-2">
<span class="bg-slate-800/80 px-2 py-1 rounded text-slate-300 border border-slate-700/50">${ticketCategory}</span>
 <span>${
    ticketDate ? new Date(ticketDate).toLocaleDateString("pt-BR") : "-"
  }</span>
 </div>
</div>
 </a>
`;
};

const renderTickets = (tickets) => {
  if (!ticketsContainer) return;
  if (loadingText) loadingText.remove();

  if (!tickets || tickets.length === 0) {
    ticketsContainer.innerHTML =
      '<div class="col-span-full flex flex-col items-center justify-center py-12 text-slate-500"><p class="text-lg">Nenhum chamado encontrado.</p><p class="text-sm opacity-70">Tente mudar o filtro ou abra um novo.</p></div>';
    return;
  }

  ticketsContainer.innerHTML = tickets.map(createTicketCard).join("");
};

// ----------------------------------------------------
// 2. Lógica Principal (COM FILTRO NO FRONTEND)
// ----------------------------------------------------

const loadUserTickets = async (statusFilter = "") => {
  if (!ticketsContainer) return;

  if (ticketsContainer.children.length === 0) {
    ticketsContainer.innerHTML =
      '<p class="text-center text-slate-400 col-span-full py-8 animate-pulse">Carregando dados da força...</p>';
  }

  try {
    const response = await fetch(`${API_BASE_URL}/tickets`, {
      headers: {
        Authorization: `Bearer ${auth_token}`,
      },
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      throw new Error("Resposta inválida do servidor.");
    }

    if (!response.ok) {
      throw new Error(data.error || "Falha ao carregar seus tickets.");
    }

    let tickets = data.tickets || [];

    if (statusFilter && statusFilter !== "") {
      tickets = tickets.filter((ticket) => {
        const s = ticket.Ticket_Status || ticket.status || "Aberto";
        return s === statusFilter;
      });
    }

    renderTickets(tickets);
  } catch (error) {
    console.error("Erro ao carregar tickets:", error);
    ticketsContainer.innerHTML = `<div class="col-span-full text-center py-8"><p class="text-sith-red font-bold mb-2">Erro de Conexão</p><p class="text-slate-400 text-sm">${error.message}</p></div>`;
    showToast("Erro", "Não foi possível buscar seus chamados.", "error");
  }
};

// ----------------------------------------------------
// 3. Lógica do CHATBOT (Correções para Recarga Aplicadas)
// ----------------------------------------------------

/**
 * Abre o modal do chatbot.
 */
const openChatbotModal = () => {
  if (chatbotModal) {
    chatbotModal.classList.remove("hidden");
    chatbotModal.classList.add("flex");
    chatbotInput.focus();
  }
};

/**
 * Fecha o modal do chatbot e limpa o campo de entrada.
 */
const closeChatbotModal = () => {
  if (chatbotModal) {
    chatbotModal.classList.add("hidden");
    chatbotModal.classList.remove("flex");
    chatbotForm.reset(); // Reseta o texto de resposta
    if (chatbotResponseText) {
      chatbotResponseText.innerHTML =
        "Saudações, usuário. Qual é o seu problema? Descreva-o brevemente abaixo.";
    }
  }
};

/**
 * Lida com o envio da mensagem ao chatbot.
 */
const handleChatbotSubmit = async (event) => {
  event.preventDefault();
  const message = chatbotInput.value.trim();
  if (!message) return; // Desabilitar UI e mostrar loading

  const sendBtn = document.getElementById("send-chatbot-message");
  sendBtn.disabled = true;
  sendBtn.textContent = "Analisando...";
  chatbotResponseText.textContent =
    "Processando... C3PO está analisando a natureza do seu problema...";

  try {
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth_token}`,
      },
      body: JSON.stringify({ message: message }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Erro no Chatbot."); // ✅ Exibir resposta da IA diretamente no modal

    chatbotResponseText.innerHTML = data.bot_response; // Se a IA criou um ticket (verificado pelo backend retornando create_ticket: true e o ticket_id)

    if (data.ticket_id) {
      // Modificado para usar data.ticket_id, que vem do controller
      showToast(
        "Ticket Criado pela IA",
        `Chamado #${data.ticket_id} criado. Verifique sua lista.`, // Usando o ID retornado
        "success"
      ); // 🚀 CORREÇÃO APLICADA: Força o recarregamento da lista de tickets
      const currentFilter =
        document.getElementById("status-filter")?.value || "";
      await loadUserTickets(currentFilter); // Usa 'await' para garantir que a atualização termine // closeChatbotModal(); // Opcional: fechar modal após criar ticket
    }
  } catch (error) {
    console.error("Erro no Chatbot:", error);
    chatbotResponseText.textContent = `[ERRO]: ${error.message}. Tente novamente.`;
    showToast("Erro no Chatbot", error.message, "error");
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = "Analisar Problema (Enviar)";
    chatbotInput.value = ""; // Limpa input
  }
};

// ----------------------------------------------------
// 4. Inicialização (Correção para Enter Aplicada)
// ----------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("tickets-container")) return; // 1. Carrega tickets iniciais

  loadUserTickets(); // 2. Configura o Filtro

  const statusFilter = document.getElementById("status-filter");
  if (statusFilter) {
    statusFilter.addEventListener("change", (e) => {
      const selectedStatus = e.target.value;
      loadUserTickets(selectedStatus);
    });
  } // 3. Modais e Botões

  const newTicketBtn = document.getElementById("new-ticket-btn");
  const cancelNewTicketBtn = document.getElementById("cancel-new-ticket");
  const chatbotBtn = document.getElementById("chatbot-ticket-btn");
  const closeChatbotBtn = document.getElementById("close-chatbot-btn");

  if (newTicketBtn) {
    newTicketBtn.addEventListener("click", () => {
      newTicketModal.classList.remove("hidden");
      newTicketModal.classList.add("flex");
    });
  }

  if (cancelNewTicketBtn) {
    cancelNewTicketBtn.addEventListener("click", () => {
      newTicketModal.classList.add("hidden");
      newTicketModal.classList.remove("flex");
      newTicketForm.reset();
    });
  }

  if (newTicketForm) {
    newTicketForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target;
      const newTicket = {
        title: document.getElementById("ticket-title").value,
        description: document.getElementById("ticket-description").value,
        category: document.getElementById("ticket-category").value,
        priority: document.getElementById("ticket-priority").value,
      };

      showToast("Enviando", "Criando novo chamado...", "info");

      try {
        const response = await fetch(`${API_BASE_URL}/tickets/new`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${auth_token}`,
          },
          body: JSON.stringify(newTicket),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Falha ao criar o chamado.");
        }

        form.reset();
        newTicketModal.classList.add("hidden");
        newTicketModal.classList.remove("flex");

        showToast(
          "Sucesso",
          `Chamado #${data.id_ticket || "Novo"} criado!`,
          "success"
        );

        const currentFilter =
          document.getElementById("status-filter")?.value || "";
        loadUserTickets(currentFilter);
      } catch (error) {
        console.error("Erro ao criar ticket:", error);
        showToast("Erro", error.message, "error");
      }
    });
  } // Configura listeners do Chatbot

  if (chatbotBtn) {
    chatbotBtn.addEventListener("click", openChatbotModal);
  }
  if (closeChatbotBtn) {
    closeChatbotBtn.addEventListener("click", closeChatbotModal);
  }
  if (chatbotForm) {
    // Listener para submissão normal (clique no botão)
    chatbotForm.addEventListener("submit", handleChatbotSubmit);
  }

  // 🚀 CORREÇÃO PARA O ENTER NO TEXTAREA (CHATBOT INPUT)
  if (chatbotInput) {
    chatbotInput.addEventListener("keydown", (e) => {
      // Verifica se a tecla pressionada é Enter (key 'Enter')
      // E verifica se o SHIFT não está pressionado (para permitir SHIFT+ENTER para nova linha)
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault(); // Impede o comportamento padrão (nova linha) // Simula a submissão do formulário
        chatbotForm.dispatchEvent(new Event("submit"));
      }
    });
  }
});
