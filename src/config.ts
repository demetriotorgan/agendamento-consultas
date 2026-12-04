export type ModelConfig = {
  apiKey: string;
  models: string[];
  temperature: number;
};
console.assert(process.env.GROQ_API_KEY, 'GROQ_API_KEY is not set in environment variables');


// O modelo qwen/qwen3.8-27b suporta JSON Schema Mode (best-effort) no Groq,
// o que permite ao LangChain gerar a resposta estruturada via providerStrategy.
// Campos opcionais no schema exigem o modo best-effort (strict: false).
export const config: ModelConfig = {
  apiKey: process.env.GROQ_API_KEY!,
  models: ['qwen/qwen3.8-27b'],
  temperature: 0.7,
};