import { Request, Response } from "express";
// Importa a função que você já tem no serviço
import { triageMessage } from "../services/geminiService";
import { TicketModel } from "../models/ticketModels";
import { AuthClaims } from "./auth_controller";

interface ChatRequest {
  message: string;
}

export const handleChatInteraction = async (
  req: Request<{}, {}, ChatRequest>,
  res: Response
) => {
  const user = req.user as AuthClaims;
  const { message } = req.body;

  // 1. Validações Básicas
  if (!user || !user.id) {
    return res.status(401).json({ error: "Usuário não autenticado." });
  }

  if (!message) {
    return res.status(400).json({ error: "Mensagem vazia." });
  }

  try {
    // 2. Chama a IA (Seu código existente)
    const analysis = await triageMessage(message);

    // 3. A IA decidiu que é para criar um ticket?
    if (analysis.create_ticket) {
      // 🛠️ Tratamento de acento (O Gemini manda 'Média', o DB quer 'Media')
      let priorityFormatted = analysis.priority;
      if (priorityFormatted === "Média") {
        priorityFormatted = "Media" as any;
      }

      // 4. Cria o ticket no Banco AUTOMATICAMENTE
      const ticketId = await TicketModel.create({
        title: analysis.title,
        description: analysis.description,
        category: analysis.category,
        priority: priorityFormatted as any,
        userId: user.id, // Pega o ID do usuário logado (Token)
      });

      // 5. Responde para o usuário com o ID do ticket criado
      return res.status(201).json({
        bot_response: `Entendi! Criei um chamado para você sobre "${analysis.title}". A prioridade foi definida como ${analysis.priority}. O número do protocolo é #${ticketId}.`,
        ticket_id: ticketId,
        analysis_data: analysis,
      });
    } else {
      // 6. A IA decidiu que NÃO é um chamado (ex: "Oi", "Obrigado")
      // Apenas repassa a resposta simpática da IA
      return res.status(200).json({
        bot_response: analysis.assistant_message,
        create_ticket: false,
      });
    }
  } catch (error) {
    console.error("Erro no Chatbot Automático:", error);
    return res
      .status(500)
      .json({
        error: "Desculpe, tive um erro interno ao processar seu pedido.",
      });
  }
};
