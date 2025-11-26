import { connectionModel } from "./connectionModels";

// Definição dos tipos
export type Priority = "Baixa" | "Media" | "Alta";

interface TicketData {
  title: string;
  description: string;
  category: string;
  priority: Priority;
  userId: number;
}

// Interface de atualização flexível (para PUT)
export interface UpdateTicketData {
  title?: string;
  description?: string;
  category?: string;
  priority?: string;
}

// Interface completa do banco (para tipagem do retorno da API)
export interface TicketDB {
  ID_Ticket: number;
  Ticket_Title: string;
  Ticket_Description: string;
  Ticket_Category: string;
  Ticket_Status: string;
  Ticket_Priority: Priority;
  ID_User_Requesting: number;
  user_name?: string;
  created_at: Date | string;
  updated_at?: Date | string;
}

interface OkPacketResult {
  affectedRows: number;
  insertId: number;
}

export class TicketModel {
  // 1. CREATE TICKET
  static async create(data: TicketData): Promise<number> {
    try {
      // Nota: Sua tabela deve ter 'updated_at' com DEFAULT/ON UPDATE CURRENT_TIMESTAMP
      const [result] = (await connectionModel.query(
        `INSERT INTO tickets (Ticket_Title, Ticket_Description, Ticket_Category, Ticket_Priority, ID_User_Requesting, Ticket_Status) VALUES (?, ?, ?, ?, ?, 'Aberto')`,
        [
          data.title,
          data.description,
          data.category,
          data.priority,
          data.userId,
        ]
      )) as unknown as [OkPacketResult, any];
      return result.insertId;
    } catch (error) {
      console.error("Erro no Model create:", error);
      throw new Error("Falha ao criar ticket.");
    }
  } // 2. LIST BY USER

  static async listByUser(userId: number): Promise<any[]> {
    try {
      const [rows] = await connectionModel.query(
        `SELECT * FROM tickets WHERE ID_User_Requesting = ? ORDER BY created_at DESC`,
        [userId]
      );
      return rows as any[];
    } catch (error) {
      console.error("Erro no Model listByUser:", error);
      throw new Error("Falha ao listar tickets.");
    }
  } // 3. GET BY ID (Com JOIN e a CORREÇÃO do updated_at)
  static async getById(ticketId: number): Promise<TicketDB | undefined> {
    try {
      // ✅ SQL CORRIGIDO: Removida a indentação dentro do template string
      const [rows] = (await connectionModel.query(
        `SELECT t.*, u.user_name as user_name, t.updated_at 
FROM tickets t
LEFT JOIN users u ON t.ID_User_Requesting = u.id_user 
WHERE t.ID_Ticket = ?`,
        [ticketId]
      )) as unknown as [TicketDB[], any];
      return rows[0];
    } catch (error) {
      console.error("Erro no Model getById:", error);
      throw new Error("Falha ao buscar ticket.");
    }
  } // 4. GET TICKET DETAILS (Status check for admin_controller)
  static async getTicketDetails(
    ticketId: number
  ): Promise<TicketDB | undefined> {
    try {
      const [rows] = (await connectionModel.query(
        `SELECT ID_Ticket, Ticket_Status FROM tickets WHERE ID_Ticket = ?`,
        [ticketId]
      )) as unknown as [TicketDB[], any];

      return rows[0];
    } catch (error) {
      console.error("Erro no Model getTicketDetails:", error);
      throw new Error("Falha ao buscar status do ticket.");
    }
  } // 5. UPDATE TICKET (Implementado de forma dinâmica)
  static async update(
    ticketId: number,
    data: UpdateTicketData
  ): Promise<number> {
    try {
      const fields: string[] = [];
      const values: any[] = [];

      if (data.title !== undefined) {
        fields.push("Ticket_Title = ?");
        values.push(data.title);
      }
      if (data.description !== undefined) {
        fields.push("Ticket_Description = ?");
        values.push(data.description);
      }
      if (data.category !== undefined) {
        fields.push("Ticket_Category = ?");
        values.push(data.category);
      }
      if (data.priority !== undefined) {
        fields.push("Ticket_Priority = ?");
        values.push(data.priority);
      }

      if (fields.length === 0) return 0;

      values.push(ticketId);
      const sql = `UPDATE tickets SET ${fields.join(", ")} WHERE ID_Ticket = ?`;

      const [result] = (await connectionModel.query(
        sql,
        values
      )) as unknown as [OkPacketResult, any];

      return result.affectedRows;
    } catch (error) {
      console.error("Erro no Model update:", error);
      throw new Error("Falha ao atualizar ticket.");
    }
  } // 6. CLOSE TICKET
  static async closeTicket(ticketId: number): Promise<number> {
    try {
      const [result] = (await connectionModel.query(
        `UPDATE tickets SET Ticket_Status = 'Fechado' WHERE ID_Ticket = ?`,
        [ticketId]
      )) as unknown as [OkPacketResult, any];
      return result.affectedRows;
    } catch (error) {
      console.error("Erro no Model closeTicket:", error);
      throw new Error("Falha ao fechar ticket.");
    }
  } // 7. getAllTickets (Para Dashboard Admin)
  static async getAllTickets(): Promise<any[]> {
    try {
      // ✅ SQL CORRIGIDO: Removida a indentação dentro do template string
      const [rows] = await connectionModel.query(`SELECT 
t.*, 
u.user_name as user_name, 
u.user_email as user_email 
FROM tickets t
LEFT JOIN users u ON t.ID_User_Requesting = u.id_user 
ORDER BY t.created_at DESC`);
      return rows as any[];
    } catch (error) {
      console.error("Erro no Model getAllTickets:", error);
      throw new Error("Falha ao carregar todos os tickets.");
    }
  } // 8. updateTicketPriority (Para Dashboard Admin)
  static async updateTicketPriority(
    ticketId: number,
    priority: Priority
  ): Promise<OkPacketResult> {
    try {
      const [result] = (await connectionModel.query(
        `UPDATE tickets SET Ticket_Priority = ? WHERE ID_Ticket = ?`,
        [priority, ticketId]
      )) as unknown as [OkPacketResult, any];

      return result;
    } catch (error) {
      console.error("Erro no Model updateTicketPriority:", error);
      throw new Error("Falha ao atualizar prioridade.");
    }
  }
}
