export enum UserRole {
  CLIENT = "cliente",
  ADMIN = "administrador",
}

export interface User {
  id?: number;
  email: string;
  password: string; // O hash do bcrypt
  name: string;
  role: UserRole;
}

export interface Ticket {
  id_ticket?: number; // ID do ticket (chave primária)
  ticket_title: string; // Título do chamado
  ticket_description: string; // Descrição detalhada do problema
  ticket_client_id: number; // ID do usuário que abriu o chamado
  ticket_status?: string; // Ex: "Aberto", "Fechado"
  ticket_priority?: string; // Ex: "Baixa", "Média", "Alta"
  created_at?: Date; // Data de criação
  updated_at?: Date; // Data da última atualização
}
