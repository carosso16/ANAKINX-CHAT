import { Router, RequestHandler } from "express";

// --- IMPORTS DOS CONTROLLERS ---
import {
  createTicket,
  listTickets,
  closeTicket,
  getTicketDetails,
  updateTicket,
} from "./controller/ticketController";

import { loginHandler, authenticateToken } from "./controller/auth_controller";
import { createUser, renderRegisterPage } from "./controller/userController";

import {
  adminDashboardPageHandler,
  getAdminDashboardDataApi,
  setTicketPriorityHandler,
  deleteUserHandler,
  changeUserRoleHandler, // ✅ IMPORTADO: Handler para mudar permissão
} from "./controller/admin_controller";

import { handleChatInteraction } from "./controller/chat_controller";

const router = Router();

// --- ROTA DE DEBUG (Opcional) ---
router.get("/", (req, res) => {
  res.json({
    message: "API Online",
    endpoints: [
      "PUT /api/tickets/:id",
      "GET /api/tickets/:id",
      "POST /api/auth/login",
      "PATCH /api/admin/users/:user_id/role", // Documentando a nova rota
    ],
  });
});

/* ==================================================================
   🔐 AUTENTICAÇÃO
   ================================================================== */
router.post("/auth/login", loginHandler as unknown as RequestHandler);

// ✅ CORREÇÃO AQUI: Mudando de "/register" para "/auth/register"
router.get("/register", renderRegisterPage as unknown as RequestHandler);
router.post("/register", createUser as unknown as RequestHandler);

/* ==================================================================
   🤖 CHATBOT
   ================================================================== */
router.post(
  "/chat",
  authenticateToken,
  handleChatInteraction as unknown as RequestHandler
);

/* ==================================================================
   🎫 TICKETS
   ================================================================== */
// Criar Ticket
router.post(
  "/tickets/new",
  authenticateToken,
  createTicket as unknown as RequestHandler
);

// Listar Tickets
router.get(
  "/tickets",
  authenticateToken,
  listTickets as unknown as RequestHandler
);

// Detalhes do Ticket (GET)
router.get(
  "/tickets/:id",
  authenticateToken,
  getTicketDetails as unknown as RequestHandler
);

// Editar Ticket (PUT)
router.put(
  "/tickets/:id",
  authenticateToken,
  updateTicket as unknown as RequestHandler
);

// Fechar Ticket (POST)
router.post(
  "/tickets/:id/close",
  authenticateToken,
  closeTicket as unknown as RequestHandler
);

/* ==================================================================
   👮 ADMINISTRAÇÃO
   ================================================================== */
router.get(
  "/admin/dashboard",
  authenticateToken,
  adminDashboardPageHandler as unknown as RequestHandler
);

router.get(
  "/admin/dashboard/data",
  authenticateToken,
  getAdminDashboardDataApi as unknown as RequestHandler
);

router.post(
  "/admin/ticket/:ticket_id/priority",
  authenticateToken,
  setTicketPriorityHandler as unknown as RequestHandler
);

// Deletar Usuário (Banimento)
router.delete(
  "/admin/users/:user_id",
  authenticateToken,
  deleteUserHandler as unknown as RequestHandler
);

// ✅ NOVA ROTA: Alterar Permissão de Usuário (Admin/Cliente)
router.patch(
  "/admin/users/:user_id/role",
  authenticateToken,
  changeUserRoleHandler as unknown as RequestHandler
);

export default router;
