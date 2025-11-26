// src/services/authService.ts
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Verifica se a senha bate com o hash
export const passwordVerify = (
  plainPassword: string,
  hashedPassword: string
): boolean => {
  return bcrypt.compareSync(plainPassword, hashedPassword);
};

// Gera um JWT
export const jwtGen = (userId: number, role: string): string => {
  const secret = process.env.JWT_SECRET || "default_secret";
  // Gerar token com campo `id` para compatibilidade com ticketController
  return jwt.sign({ id: userId, role }, secret, { expiresIn: "1h" });
};
