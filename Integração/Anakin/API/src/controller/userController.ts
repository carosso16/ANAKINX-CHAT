import { Request, Response } from "express";
import { connectionModel } from "../models/connectionModels";
import bcrypt from "bcryptjs";

// Estrutura de dados esperada no corpo da requisição
interface RegisterPayload {
  user_name: string;
  user_email: string;
  user_password: string;
  user_role: string; // "Cliente" ou "Administrador"
}

// 🔹 Criar novo usuário (POST /register)
export const createUser = async (req: Request, res: Response) => {
  try {
    const { user_name, user_email, user_password, user_role }: RegisterPayload =
      req.body;

    // Validação básica
    if (!user_name || !user_email || !user_password || !user_role) {
      return res
        .status(400)
        .json({ error: "Todos os campos são obrigatórios." });
    }

    // Define role padrão (caso venha algo inválido)
    const allowedRoles = ["Cliente", "Administrador"];
    const role = allowedRoles.includes(user_role) ? user_role : "Cliente";

    // Gera hash da senha
    const hashedPassword = await bcrypt.hash(user_password, 10);

    // Verifica se o e-mail já existe
    const [existingUser]: any = await connectionModel.query(
      "SELECT * FROM Users WHERE User_Email = ?",
      [user_email]
    );

    if (existingUser.length > 0) {
      return res
        .status(409)
        .json({ error: "Este e-mail já está registrado. Tente outro." });
    }

    // Insere o novo usuário
    const [result]: any = await connectionModel.query(
      "INSERT INTO Users (User_Name, User_Email, User_Password, User_Role) VALUES (?, ?, ?, ?)",
      [user_name, user_email, hashedPassword, role]
    );

    res.status(201).json({
      message: "Usuário registrado com sucesso!",
      user: {
        id_user: result.insertId,
        user_name,
        user_email,
        user_role: role,
      },
    });
  } catch (error) {
    console.error("Erro ao registrar usuário:", error);
    res.status(500).json({ error: "Erro interno no servidor." });
  }
};

// 🔹 Renderizar página de registro (GET /register)
export const renderRegisterPage = async (req: Request, res: Response) => {
  try {
    // Caso use HTML e EJS / Handlebars, renderize a página aqui
    // Exemplo:
    // return res.render("register", { user_name_val: "", user_email_val: "", error_message: "" });

    // Caso sua API seja apenas backend JSON:
    return res.status(200).json({
      message: "Rota de registro pronta. Envie dados via POST /register",
    });
  } catch (error) {
    console.error("Erro ao carregar página de registro:", error);
    res.status(500).json({ error: "Erro ao carregar página de registro." });
  }
};
export default {
  createUser,
  renderRegisterPage,
};
