import express from "express";
import cors from "cors";
import router from "./router";

const app = express();

// 1. Definição da Configuração CORS (Deve vir antes do uso!)
const corsOptions = {
  // Permite todas as origens para desenvolvimento. Mantenha '*' por enquanto.
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"], // ✅ ESSENCIAL: Permite o cabeçalho Authorization para o JWT
  allowedHeaders: ["Content-Type", "Authorization"],
};

// 2. USO DO MIDDLEWARE CORS (Configurado, sem duplicação)
app.use(cors(corsOptions));

// 3. MIDDLEWARE PARA PARSING DE JSON (Apenas uma vez)
app.use(express.json());

// 4. ROTAS DE API (Vem depois dos middlewares de segurança/parsing)
app.use("/api", router);

app.get("/teste-direto", (req, res) => {
  res.json({ message: "O app.ts está funcionando!" });
});

// 5. ROTA DE HEALTH CHECK (Mantida)
app.get("/", (req, res) => res.json({ message: "API funcionando! 🚀" }));

// ⚠️ NOTA: Se você tiver um Middleware de Erro Global (404/500)
// ele deve vir aqui, no final, para garantir que retorne JSON para rotas /api.

export default app;
