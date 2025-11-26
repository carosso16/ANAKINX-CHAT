import { Request, Response, NextFunction } from "express";
import { UserModel, User, UserRole } from "../models/userModels";
import { passwordVerify, jwtGen } from "../services/authService";
import jwt from "jsonwebtoken";

// --- 1. Definições de Tipagem Global (Para o req.user funcionar) ---
export interface AuthClaims {
  id: number;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthClaims;
    }
  }
}

// --- 2. O Middleware de Autenticação (Agora aqui dentro) ---
export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Token de acesso ausente." });
  }

  const SECRET = process.env.JWT_SECRET || "secret_default";

  try {
    const claims = jwt.verify(token, SECRET) as AuthClaims;
    req.user = claims; // Salva os dados no request para o próximo passo usar
    next(); // 🟢 Passa para o próximo controller (ex: createTicket)
  } catch (err) {
    return res.status(403).json({ error: "Token inválido ou expirado." });
  }
};

// --- 3. Lógica de Login (Mantida igual) ---
export interface LoginData {
  email: string;
  password: string;
}

export const loginHandler = async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginData;

  try {
    const user: User | null = await UserModel.getUserByEmail(email);

    if (!user) {
      return res.status(401).json({
        error: "Utilizador não encontrado ou credenciais inválidas.",
      });
    }

    const passwordMatches = passwordVerify(password, user.user_password);

    if (!passwordMatches) {
      return res.status(401).json({
        error: "Credenciais inválidas",
      });
    }

    if (!user.user_id) {
      return res.status(500).json({
        error: "Erro interno (ID ausente).",
      });
    }

    const token = jwtGen(user.user_id, user.user_role);

    res.status(200).json({
      token,
      role: user.user_role,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Erro interno no servidor ao tentar login.",
    });
  }
};
