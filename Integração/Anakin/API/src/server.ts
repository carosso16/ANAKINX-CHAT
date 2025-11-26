import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
// 👇 Importação do router.ts
import router from "./router";

const app: Express = express();

// --- CONFIGURAÇÕES CORS E BODY PARSER ---
const corsOptions = {
  origin: "*",
  // Permitimos todos os métodos necessários (GET, POST, PUT, DELETE, PATCH, OPTIONS)
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.use(express.json());

// --- ROTAS ---

// Rota de teste direto (Para confirmar que o servidor iniciou)
app.get("/teste-direto", (req, res) => {
  res.json({ message: "O servidor ANAKINX está rodando! 🎉" });
});

// Montagem das rotas da API no prefixo /api
app.use("/api", router);

// --- HANDLERS DE ERRO ---
app.use((req: Request, res: Response, next: NextFunction) => {
  // Se nenhuma rota acima atendeu, retorna 404
  if (req.originalUrl.startsWith("/api")) {
    console.log(`[404] Rota não encontrada: ${req.method} ${req.originalUrl}`);
    return res
      .status(404)
      .json({
        error:
          "Endpoint da API não encontrado. Verifique o caminho e o método.",
      });
  }
  res.status(404).send("<h1>404: Página Não Encontrada</h1>");
});

// --- 🚀 INICIAR O SERVIDOR ---
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n✅ Servidor RODANDO na porta ${PORT}`);
  console.log(`🔗 Teste: http://localhost:${PORT}/teste-direto\n`);
});

export default app;
