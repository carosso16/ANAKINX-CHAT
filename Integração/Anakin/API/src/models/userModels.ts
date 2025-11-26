import { connectionModel } from "./connectionModels";
import { RowDataPacket, OkPacket } from "mysql2/promise";

export enum UserRole {
  Cliente = "Cliente",
  Administrador = "Administrador",
}

export interface User {
  user_id?: number;
  user_name: string;
  user_email: string;
  user_password: string;
  user_role: UserRole;
}

export class UserModel {
  static buildUser(
    name: string,
    email: string,
    password: string,
    role: UserRole
  ): User {
    return {
      user_name: name,
      user_email: email,
      user_password: password,
      user_role: role,
    };
  }

  static async saveUserInDb(newUser: User): Promise<OkPacket> {
    const [result]: [OkPacket, any] = await connectionModel.execute(
      `INSERT INTO users (User_Name, User_Email, User_Password, User_Role) VALUES (?, ?, ?, ?)`,
      [
        newUser.user_name,
        newUser.user_email,
        newUser.user_password,
        newUser.user_role,
      ]
    );
    return result;
  }

  static async getUserByEmail(email: string): Promise<User | null> {
    const [rows]: [RowDataPacket[], any] = await connectionModel.execute(
      `SELECT ID_User, User_Name, User_Email, User_Password, User_Role FROM users WHERE User_Email = ?`,
      [email]
    );

    if (rows.length === 0) return null;

    const row = rows[0] as any;
    let userRole: UserRole;
    if (row.User_Role.toLowerCase() === "cliente") userRole = UserRole.Cliente;
    else if (row.User_Role.toLowerCase() === "administrador")
      userRole = UserRole.Administrador;
    else throw new Error(`Valor inválido para UserRole: ${row.User_Role}`);

    return {
      user_id: row.ID_User,
      user_name: row.User_Name,
      user_email: row.User_Email,
      user_password: row.User_Password,
      user_role: userRole,
    };
  }

  public static async getAllUsers(): Promise<Omit<User, "user_password">[]> {
    const query = `
            SELECT 
                ID_User as user_id, 
                User_Name as user_name, 
                User_Email as user_email, 
                User_Role as user_role 
            FROM users
        `;
    try {
      const [rows] = await connectionModel.execute(query);
      return rows as Omit<User, "user_password">[];
    } catch (error) {
      console.error("[ERRO FATAL - UserModel.getAllUsers]", error);
      throw new Error("Falha ao buscar todos os usuários.");
    }
  }

  // --- NOVO MÉTODO PARA ATUALIZAR CARGO ---
  public static async updateUserRole(
    userId: number,
    newRole: UserRole
  ): Promise<OkPacket> {
    const query = "UPDATE users SET User_Role = ? WHERE ID_User = ?";
    try {
      const [result]: [OkPacket, any] = await connectionModel.execute(query, [
        newRole,
        userId,
      ]);
      return result;
    } catch (error) {
      console.error("Erro no UserModel.updateUserRole:", error);
      throw new Error("Falha ao atualizar o cargo do usuário.");
    }
  }

  public static async deleteUser(userId: number): Promise<OkPacket> {
    const query = "DELETE FROM users WHERE ID_User = ?";
    try {
      const [result]: [OkPacket, any] = await connectionModel.execute(query, [
        userId,
      ]);
      return result;
    } catch (error) {
      console.error("Erro no UserModel.deleteUser:", error);
      throw new Error("Falha ao deletar o usuário.");
    }
  }
}
