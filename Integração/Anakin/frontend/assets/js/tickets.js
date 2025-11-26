// assets/js/tickets.js

const PRIORITY_STYLES = {
  Crítica: {
    bg: "bg-red-900/50",
    text: "text-sith-red",
    border: "border-sith-red",
  },
  Alta: {
    bg: "bg-orange-900/50",
    text: "text-orange-400",
    border: "border-orange-400",
  },
  Média: {
    bg: "bg-yellow-900/50",
    text: "text-yellow-400",
    border: "border-yellow-400",
  },
  Media: {
    bg: "bg-yellow-900/50",
    text: "text-yellow-400",
    border: "border-yellow-400",
  },
  Baixa: {
    bg: "bg-blue-900/50",
    text: "text-blue-400",
    border: "border-blue-400",
  },
};

const STATUS_STYLES = {
  Aberto: { text: "text-blue-400", dot: "bg-blue-400" },
  "Em andamento": { text: "text-yellow-400", dot: "bg-yellow-400" },
  Resolvido: { text: "text-green-400", dot: "bg-green-400" },
  Fechado: { text: "text-slate-400", dot: "bg-slate-400" },
};

function createTicketCard(ticket) {
  // 🔍 NORMALIZAÇÃO DE DADOS (Baseado no print do seu Banco de Dados)
  // Tenta ler ID_Ticket (DB), id_ticket (Model antigo) ou id (Genérico)
  const id = ticket.ID_Ticket || ticket.id_ticket || ticket.id;
  const title =
    ticket.Ticket_Title || ticket.ticket_title || ticket.title || "Sem Título";
  const description =
    ticket.Ticket_Description ||
    ticket.ticket_description ||
    ticket.description ||
    "Sem descrição";

  // Prioridade e Status
  const rawPriority =
    ticket.Ticket_Priority ||
    ticket.ticket_priority ||
    ticket.priority ||
    "Baixa";
  const rawStatus = ticket.Ticket_Status || ticket.status || "Aberto";

  // Se não tiver ID, ignora para não criar link quebrado
  if (!id) {
    console.warn("Card ignorado (sem ID):", ticket);
    return "";
  }

  // Ajustes visuais
  const displayPriority = rawPriority === "Media" ? "Média" : rawPriority;
  const priorityStyle =
    PRIORITY_STYLES[rawPriority] || PRIORITY_STYLES["Baixa"];
  const statusStyle = STATUS_STYLES[rawStatus] || STATUS_STYLES["Aberto"];

  return `
        <a href="ticket-detail.html?id=${id}" class="
            block p-5 rounded-2xl border ${priorityStyle.border}/50 
            bg-sith-panel/90 shadow-lg hover:shadow-sith-glow/60 
            hover:border-${priorityStyle.border} transition ease-in-out duration-300
            animate-sith-fade-in
        ">
            <header class="flex items-start justify-between mb-3">
                <h3 class="text-base font-semibold text-slate-100 line-clamp-2">${title}</h3>
                <span class="text-xs font-mono text-slate-400 ml-4">#${id}</span>
            </header>

            <p class="text-xs text-slate-400 mb-4 line-clamp-3">${description}</p>

            <div class="flex items-center justify-between text-xs">
                <div class="flex items-center gap-1">
                    <span class="h-2 w-2 rounded-full ${statusStyle.dot}"></span>
                    <span class="${statusStyle.text}">${rawStatus}</span>
                </div>

                <div class="px-2 py-[2px] rounded-full text-[10px] font-medium 
                    ${priorityStyle.bg} ${priorityStyle.text} border border-current">
                    ${displayPriority}
                </div>
            </div>
        </a>
    `;
}

/**
 * Busca e exibe a lista de tickets do usuário (incluindo filtros).
 */
async function fetchAndRenderTickets(filters = {}) {
  const ticketsContainer = document.getElementById("tickets-container");
  const token = getAuthToken();

  // Se não houver token ou se não estivermos na página de dashboard, sai.
  if (!token || !ticketsContainer) {
    return;
  }

  ticketsContainer.innerHTML =
    '<p class="text-center text-slate-400 col-span-full">Carregando chamados...</p>';

  try {
    const response = await fetch(`${API_BASE_URL}/tickets`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    // Parse seguro para evitar erro de HTML
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error("Erro parse JSON Dashboard:", responseText);
      throw new Error("Erro de comunicação com o servidor.");
    }

    if (response.ok) {
      let tickets = data.tickets || [];

      // 🔍 FILTROS NO FRONTEND (Atualizados para as colunas do DB)
      if (filters.search) {
        const term = filters.search.toLowerCase();
        tickets = tickets.filter((t) => {
          const tTitle = (
            t.Ticket_Title ||
            t.ticket_title ||
            t.title ||
            ""
          ).toLowerCase();
          const tDesc = (
            t.Ticket_Description ||
            t.ticket_description ||
            t.description ||
            ""
          ).toLowerCase();
          const tId = String(t.ID_Ticket || t.id_ticket || t.id);
          return (
            tTitle.includes(term) || tDesc.includes(term) || tId.includes(term)
          );
        });
      }

      if (filters.status) {
        tickets = tickets.filter(
          (t) => (t.Ticket_Status || t.status) === filters.status
        );
      }

      if (filters.priority) {
        // Ajuste para DB que usa 'Média' ou 'Media'
        const filterVal =
          filters.priority === "Média" ? "Media" : filters.priority;
        const filterValAccent = filters.priority; // Caso o banco use acento

        tickets = tickets.filter((t) => {
          const p = t.Ticket_Priority || t.priority;
          return p === filterVal || p === filterValAccent;
        });
      }

      ticketsContainer.innerHTML = "";
      if (tickets.length > 0) {
        tickets.forEach((ticket) => {
          ticketsContainer.innerHTML += createTicketCard(ticket);
        });
      } else {
        ticketsContainer.innerHTML =
          '<p class="text-center text-slate-400 col-span-full">Nenhum chamado encontrado.</p>';
      }
    } else {
      showToast(data.error || "Erro ao carregar tickets.", "error");
      ticketsContainer.innerHTML =
        '<p class="text-center text-sith-red col-span-full">Acesso negado ou erro ao carregar dados.</p>';
    }
  } catch (error) {
    console.error("Erro ao listar tickets:", error);
    ticketsContainer.innerHTML =
      '<p class="text-center text-sith-red col-span-full">Erro de conexão com o servidor.</p>';
  }
}

// Inicialização do Dashboard
document.addEventListener("DOMContentLoaded", () => {
  // Só executa se o container existir (estamos no Dashboard)
  if (!document.getElementById("tickets-container")) return;

  fetchAndRenderTickets();

  // Listeners de filtro
  const searchInput = document.getElementById("search-input");
  const statusFilter = document.getElementById("status-filter");
  const priorityFilter = document.getElementById("priority-filter");

  const applyFilters = () => {
    const filters = {
      search: searchInput ? searchInput.value : "",
      status: statusFilter ? statusFilter.value : "",
      priority: priorityFilter ? priorityFilter.value : "",
    };
    fetchAndRenderTickets(filters);
  };

  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (statusFilter) statusFilter.addEventListener("change", applyFilters);
  if (priorityFilter) priorityFilter.addEventListener("change", applyFilters);
});
