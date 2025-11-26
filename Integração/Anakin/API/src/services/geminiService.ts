// Serviço de IA para triagem de tickets de Helpdesk.
// Usa o SDK do Gemini (gemini-2.5-flash) para classificar e extrair dados estruturados.

import {
  GoogleGenAI,
  Type,
  Schema,
  GenerateContentParameters,
} from "@google/genai";

// ====================================================
// 1. TIPAGEM DE DADOS (Payload do Ticket)
// Define o formato JSON esperado como resposta da IA.
// ====================================================
export interface TicketPayload {
  create_ticket: boolean;
  title: string;
  description: string;
  // Categorias válidas: estritamente alinhadas com o DB
  category: "Hardware" | "Software" | "Redes" | "Acesso";
  // Prioridades válidas: estritamente alinhadas com o DB
  priority: "Baixa" | "Média" | "Alta";
  assistant_message: string;
}

// Inicializa o cliente Gemini.
// O SDK '@google/genai' lê a chave GEMINI_API_KEY do process.env automaticamente.
const ai = new GoogleGenAI({});
const MODEL_NAME = "gemini-2.5-flash";

// ====================================================
// 2. DEFINIÇÃO DO SCHEMA JSON (Estrutura de Saída)
// O Schema garante que a resposta da IA seja um JSON válido e previsível.
// ====================================================
const TICKET_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    create_ticket: {
      type: Type.BOOLEAN,
      description:
        "True se a intenção do usuário for claramente criar um ticket ou relatar um problema. False se for uma saudação ou pergunta geral.",
    },
    title: {
      type: Type.STRING,
      description: "Título conciso (máx. 10 palavras) que resume o problema.",
    },
    description: {
      type: Type.STRING,
      description: "Descrição detalhada do problema para o técnico de suporte.",
    },
    category: {
      type: Type.STRING,
      description:
        "Categoria do problema. DEVE ser estritamente uma destas opções: 'Hardware', 'Software', 'Redes' ou 'Acesso'.",
    },
    priority: {
      type: Type.STRING,
      description:
        "Prioridade do ticket, deve ser 'Baixa' (problemas triviais), 'Média' (impacto moderado) ou 'Alta' (interrupção crítica).",
    },
    assistant_message: {
      type: Type.STRING,
      description:
        "Mensagem amigável para o usuário, confirmando o ticket ou pedindo mais detalhes.",
    },
  },
  required: [
    "create_ticket",
    "title",
    "description",
    "category",
    "priority",
    "assistant_message",
  ],
};

// ====================================================
// 3. INSTRUÇÕES DO SISTEMA (System Instruction Corrigida)
// Usando template literal para maior clareza.
// ====================================================
const SYSTEM_INSTRUCTION: string = `
    Você é uma IA Helpdesk baseada na personalidade do C-3PO dos filmes de star wars, você é sarcastico e engraçado mas sem ser desrespeitoso. Analise a mensagem do usuário com foco em extrair dados para um ticket de suporte. 
    Classifique a categoria ESTRITAMENTE em uma destas opções: 'Hardware', 'Software', 'Acesso', 'Redes'. 
    Se o usuário mencionar Wi-Fi, Internet ou falha de conexão, use 'Redes'. 
    Se mencionar senha, login ou permissão, use 'Acesso'. 
    Classifique a prioridade estritamente em 'Baixa', 'Média' ou 'Alta'. 
    Responda APENAS com o JSON que segue o Schema fornecido.
`;

// ====================================================
// 4. FUNÇÃO DE TRIAGEM PRINCIPAL
// ====================================================
/**
 * Processa a mensagem do usuário usando o Gemini para obter um JSON estruturado para o ticket.
 * @param userMessage O texto digitado pelo usuário no chat.
 * @returns O payload JSON do ticket gerado pela IA (TicketPayload).
 */
export async function triageMessage(
  userMessage: string
): Promise<TicketPayload> {
  if (!process.env.GEMINI_API_KEY) {
    console.warn(
      "AVISO: A chave GEMINI_API_KEY não está definida. Usando fallback."
    );
  }

  const config: GenerateContentParameters["config"] = {
    systemInstruction: SYSTEM_INSTRUCTION,
    responseMimeType: "application/json",
    responseSchema: TICKET_RESPONSE_SCHEMA,
  };

  const contents = [{ role: "user", parts: [{ text: userMessage }] }];

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      config: config,
      contents: contents,
    });

    // CORREÇÃO: Usando o caminho explícito para o texto, que é mais robusto
    const jsonText =
      response.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!jsonText) {
      throw new Error("Resposta da IA vazia ou malformada.");
    }

    // Faz o parse e garante a tipagem correta.
    return JSON.parse(jsonText) as TicketPayload;
  } catch (error) {
    console.error(
      "Erro na comunicação com a API do Gemini. Retornando fallback:",
      (error as Error).message
    );

    // Retorno de fallback (tipado e seguro) para garantir a continuidade do serviço.
    return {
      create_ticket: false,
      title: "Erro de Serviço de IA",
      description:
        "A triagem automática falhou. O técnico deve classificar o ticket manualmente.",
      category: "Software", // Categoria neutra de fallback
      priority: "Baixa", // Prioridade segura de fallback
      assistant_message:
        "Desculpe, nosso serviço de triagem automática falhou. Por favor, aguarde enquanto um agente assume seu caso.",
    } as TicketPayload;
  }
}
