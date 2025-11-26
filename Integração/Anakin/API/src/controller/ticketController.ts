import { Request, Response } from "express";
import { TicketModel } from "../models/ticketModels";
import { AuthClaims } from "./auth_controller";

// 1. Interface para o Body de Criação
interface CreateTicketRequest {
  title: string;
  description: string;
  category: string;
  priority: string;
}

// 2. Interface para o Body de Atualização
interface UpdateTicketRequest {
  title?: string;
  description?: string;
  category?: string;
  priority?: string;
}

// 3. Interface para os Params (URL que tem o ID)
interface TicketParams {
  id: string;
}

// ------------------------------------------------
// ROTA: POST /tickets/new
// ------------------------------------------------
export const createTicket = async (
  req: Request<{}, {}, CreateTicketRequest>,
  res: Response
) => {
  try {
    const user = req.user as AuthClaims;
    const userId = user?.id;

    if (!userId) {
      return res.status(401).json({ error: "Usuário não identificado." });
    }

    const { title, description, category, priority } = req.body;

    // Validação simples
    if (!title || !description || !category || !priority) {
      return res.status(400).json({
        error: "Dados incompletos. Faltam campos obrigatórios.",
      });
    }

    // Cria o ticket. Usamos 'as any' aqui apenas porque na criação o enum é estrito
    const ticketId = await TicketModel.create({
      title,
      description,
      category,
      priority: priority as any,
      userId,
    });

    res.status(201).json({
      message: "Ticket criado com sucesso",
      id_ticket: ticketId,
    });
  } catch (e) {
    console.error("Erro na criação do ticket:", e);
    res.status(500).json({ error: "Erro interno ao criar ticket." });
  }
};

// ------------------------------------------------
// ROTA: GET /tickets
// ------------------------------------------------
export const listTickets = async (req: Request, res: Response) => {
  try {
    const user = req.user as AuthClaims;
    const userId = user?.id;

    if (!userId) return res.status(403).json({ error: "Acesso negado." });

    const tickets = await TicketModel.listByUser(userId);
    res.json({ tickets });
  } catch (e) {
    console.error("Erro ao listar tickets:", e);
    res.status(500).json({ error: "Erro ao listar tickets" });
  }
};

// ------------------------------------------------
// ROTA: GET /tickets/:id (Detalhe do Ticket)
// ------------------------------------------------
export const getTicketDetails = async (
  req: Request<TicketParams>,
  res: Response
) => {
  try {
    const user = req.user as AuthClaims;
    const userId = user?.id;
    const userRole = user?.role;
    const idParam = req.params.id;
    const ticketId = parseInt(idParam, 10);

    if (!userId) {
      return res.status(401).json({ error: "Usuário não autenticado." });
    }
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "ID de ticket inválido." });
    }

    // 1. Busca no Model
    const ticket = await TicketModel.getById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: "Ticket não encontrado." });
    }

    // 2. Autorização (Quem pode ver?)
    // O dono ou um Administrador
    const isOwner = ticket.ID_User_Requesting == userId;
    const isAdmin = userRole === "Administrador";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        error: "Acesso negado. Você não é o solicitante deste chamado.",
      });
    }

    // 3. Retorna o Ticket
    res.json({ ticket });
  } catch (e) {
    console.error(`Erro ao buscar detalhes do ticket ${req.params.id}:`, e);
    res
      .status(500)
      .json({ error: "Erro interno ao buscar detalhes do ticket." });
  }
};

// ------------------------------------------------
// ✅ ROTA: PUT /tickets/:id (Editar Ticket)
// ------------------------------------------------
export const updateTicket = async (
  req: Request<TicketParams, {}, UpdateTicketRequest>,
  res: Response
) => {
  try {
    const user = req.user as AuthClaims;
    const userId = user?.id;
    const userRole = user?.role;
    const idParam = req.params.id;
    const ticketId = parseInt(idParam, 10);

    // Objeto desestruturado diretamente do body
    const { title, description, category, priority } = req.body;

    if (!userId) {
      return res.status(401).json({ error: "Usuário não autenticado." });
    }
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "ID de ticket inválido." });
    }

    // 1. Verifica se o ticket existe
    const ticket = await TicketModel.getById(ticketId);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket não encontrado." });
    }

    // 2. Autorização (Quem pode editar?)
    // Apenas o dono ou Admin
    const isOwner = ticket.ID_User_Requesting == userId;
    const isAdmin = userRole === "Administrador";

    if (!isOwner && !isAdmin) {
      return res
        .status(403)
        .json({ error: "Sem permissão para editar este ticket." });
    }

    // 3. ✅ CONSTRUÇÃO DO OBJETO DE ATUALIZAÇÃO PARA CUMPRIR exactOptionalPropertyTypes
    // Usamos um objeto temporário para garantir que os valores undefined (provenientes de req.body)
    // não sejam passados ao Model, resolvendo o erro estrito do TypeScript.

    const updateData: UpdateTicketRequest = {};

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
    if (priority !== undefined) updateData.priority = priority;

    // 4. Executa a atualização
    await TicketModel.update(ticketId, updateData);

    res.json({ message: "Ticket atualizado com sucesso!" });
  } catch (e) {
    console.error(`Erro ao atualizar ticket ${req.params.id}:`, e);
    res.status(500).json({ error: "Erro interno ao atualizar ticket." });
  }
};

// ------------------------------------------------
// ROTA: POST /tickets/:id/close
// ------------------------------------------------
export const closeTicket = async (
  req: Request<TicketParams>,
  res: Response
) => {
  try {
    const idParam = req.params.id;
    const ticketId = parseInt(idParam, 10);

    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const affected = await TicketModel.closeTicket(ticketId);

    if (affected > 0) {
      res.json({ message: "Ticket fechado" });
    } else {
      res.status(404).json({ error: "Ticket não encontrado" });
    }
  } catch (e) {
    res.status(500).json({ error: "Erro ao fechar ticket" });
  }
};
