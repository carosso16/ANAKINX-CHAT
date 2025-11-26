import mysql from "mysql2/promise";
// Importar o config diretamente aqui garante que o dotenv seja carregado,
// mesmo que o ficheiro principal (server.ts) não o tenha feito ou o tenha feito tarde.
import { config } from "dotenv";
config();

// Cria e exporta a Pool de Conexão.
// O nome da variável de exportação é crucial: connectionModel
export const connectionModel = mysql.createPool({
  host: process.env.HOST || "localhost",
  user: process.env.USER || "root",
  password: process.env.PASSWORD || "roottoor",
  database: process.env.DATABASE || "helpdesk",
  waitForConnections: true,
  connectionLimit: 10,
});

console.log("Pool de conexão MySQL inicializada.");
