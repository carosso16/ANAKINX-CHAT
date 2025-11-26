import { Request, Response } from "express";
import { TicketModel, Priority } from "../models/ticketModels";
import { UserModel, UserRole } from "../models/userModels";
import { AuthClaims } from "./auth_controller";

// Interfaces para Tipagem
interface TicketParams {
  ticket_id: string;
}

interface UserParams {
  user_id: string;
}

interface PriorityBody {
  priority: string;
}

interface RoleBody {
  role: string;
}

// ------------------------------------------------------------------
// 1. GET /admin/dashboard/data (Dados para popular o dashboard)
// ------------------------------------------------------------------
export const getAdminDashboardDataApi = async (req: Request, res: Response) => {
  const claims = req.user as AuthClaims;

  if (!claims || claims.role !== UserRole.Administrador) {
    return res
      .status(403)
      .json({ erro: "Acesso Negado. Somente administradores." });
  }

  try {
    const [tickets, users] = await Promise.all([
      TicketModel.getAllTickets(),
      UserModel.getAllUsers(),
    ]);
    res.status(200).json({ tickets, users });
  } catch (err) {
    console.error("Erro ao buscar dados do dashboard:", err);
    res.status(500).json({ erro: "Erro ao carregar dados do dashboard" });
  }
};

// ------------------------------------------------------------------
// 2. GET /admin/dashboard (Verificação de acesso à página)
// ------------------------------------------------------------------
export const adminDashboardPageHandler = (req: Request, res: Response) => {
  // Apenas retorna 200 OK se o middleware de autenticação (no router) passar.
  res.status(200).json({
    message:
      "Dashboard Admin - Acesso Permitido. Use /admin/dashboard/data para carregar dados.",
  });
};

// ------------------------------------------------------------------
// 3. POST /admin/ticket/:ticket_id/priority (Mudar prioridade)
// ------------------------------------------------------------------
export const setTicketPriorityHandler = async (
  req: Request<TicketParams, {}, PriorityBody>,
  res: Response
) => {
  const claims = req.user as AuthClaims;

  if (!claims || claims.role !== UserRole.Administrador) {
    return res.status(403).json({ erro: "Acesso Negado." });
  }

  const ticket_id = parseInt(req.params.ticket_id, 10);
  const { priority } = req.body;

  if (isNaN(ticket_id)) {
    return res.status(400).json({ erro: "ID do ticket inválido." });
  }

  let newPriorityEnum: Priority;

  switch (priority) {
    case "Baixa":
      newPriorityEnum = "Baixa";
      break;
    case "Média":
    case "Media":
      newPriorityEnum = "Media";
      break;
    case "Alta":
      newPriorityEnum = "Alta";
      break;
    default:
      return res.status(400).json({
        erro: "Prioridade inválida. Use: Baixa, Media (ou Média) ou Alta.",
      });
  }

  try {
    // PASSO 1: Buscar o status atual do ticket
    const currentTicket: any = await TicketModel.getTicketDetails(ticket_id);

    if (!currentTicket) {
      return res.status(404).json({ erro: "Ticket não encontrado." });
    } // ✅ CORREÇÃO FINAL: Normaliza a string para minúsculas antes de verificar

    const ticketStatus = String(currentTicket.Ticket_Status)
      .trim()
      .toLowerCase();

    // 🆕 LOG DE DEBUG: VERIFIQUE ESTA SAÍDA NO SEU TERMINAL NODE.JS
    console.log(
      `DEBUG STATUS: Ticket ID ${ticket_id} Status LIDO: '${currentTicket.Ticket_Status}', Status NORMALIZADO: '${ticketStatus}'`
    ); // PASSO 2: Implementar a Regra de Negócio: Não permite alteração se estiver fechado

    if (ticketStatus === "fechado") {
      return res.status(400).json({
        erro: "Não é possível alterar a prioridade de um ticket fechado.",
      });
    } // PASSO 3: Se não estiver fechado, atualiza a prioridade

    const result = await TicketModel.updateTicketPriority(
      ticket_id,
      newPriorityEnum
    );

    if (result.affectedRows > 0) {
      res.status(200).json({ mensagem: "Prioridade atualizada com sucesso" });
    } else {
      res.status(404).json({ erro: "Ticket não encontrado" });
    }
  } catch (err) {
    console.error("Erro ao atualizar prioridade:", err);
    res.status(500).json({ erro: "Erro interno ao atualizar prioridade" });
  }
};

// ------------------------------------------------------------------
// 4. PATCH /admin/users/:user_id/role (Mudar permissão Admin/Cliente)
// ------------------------------------------------------------------
export const changeUserRoleHandler = async (
  req: Request<UserParams, {}, RoleBody>,
  res: Response
) => {
  const claims = req.user as AuthClaims;

  if (!claims || claims.role !== UserRole.Administrador) {
    return res.status(403).json({ erro: "Acesso Negado." });
  }

  const userId = parseInt(req.params.user_id, 10);
  const { role } = req.body;

  if (isNaN(userId)) {
    return res.status(400).json({ erro: "ID do usuário inválido." });
  } // Proteção: Admin não pode alterar o próprio cargo

  if (userId === claims.id) {
    return res
      .status(400)
      .json({ erro: "Você não pode alterar seu próprio cargo." });
  }

  let newRoleEnum: UserRole; // Normalização das strings que podem vir do frontend
  if (role === "Administrador" || role === "admin") {
    newRoleEnum = UserRole.Administrador;
  } else if (role === "Cliente" || role === "user" || role === "cliente") {
    newRoleEnum = UserRole.Cliente;
  } else {
    return res.status(400).json({ erro: "Cargo inválido." });
  }

  try {
    const result = await UserModel.updateUserRole(userId, newRoleEnum);

    if (result.affectedRows > 0) {
      res
        .status(200)
        .json({ mensagem: `Usuário atualizado para ${newRoleEnum}.` });
    } else {
      res.status(404).json({ erro: "Usuário não encontrado." });
    }
  } catch (err) {
    console.error("Erro ao atualizar cargo:", err);
    res.status(500).json({ erro: "Erro interno ao atualizar cargo." });
  }
};

// ------------------------------------------------------------------
// 5. DELETE /admin/users/:user_id (Banir usuário)
// ------------------------------------------------------------------
export const deleteUserHandler = async (
  req: Request<UserParams>,
  res: Response
) => {
  const claims = req.user as AuthClaims;

  if (!claims || claims.role !== UserRole.Administrador) {
    return res.status(403).json({ erro: "Acesso Negado." });
  }

  const userId = parseInt(req.params.user_id, 10);

  if (isNaN(userId)) {
    return res.status(400).json({ erro: "ID do usuário inválido." });
  }

  if (userId === claims.id) {
    return res
      .status(400)
      .json({ erro: "Você não pode deletar sua própria conta." });
  }

  try {
    const result = await UserModel.deleteUser(userId);

    if (result.affectedRows > 0) {
      res.status(200).json({ mensagem: "Usuário deletado com sucesso" });
    } else {
      res.status(404).json({ erro: "Usuário não encontrado" });
    }
  } catch (err) {
    console.error("Erro ao deletar usuário:", err);
    res.status(500).json({ erro: "Erro interno ao deletar usuário" });
  }
};
