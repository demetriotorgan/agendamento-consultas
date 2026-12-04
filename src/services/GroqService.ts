import { ChatOpenAI } from "@langchain/openai";
import { config, type ModelConfig } from "../config.ts";
import { z } from "zod";
import { createAgent, HumanMessage, providerStrategy, SystemMessage } from "langchain";

// Contrato com união discriminada (corrige bugs 1, 2 e o retorno sem tipo)
export type StructuredResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export class GroqService {
  private config: ModelConfig;
  private llmClient: ChatOpenAI;

  constructor(configOverride?: ModelConfig) {
    this.config = configOverride ?? config;
    this.llmClient = new ChatOpenAI({
      apiKey: this.config.apiKey,
      modelName: this.config.models[0],
      temperature: this.config.temperature,
      configuration: {
        baseURL: 'https://api.groq.com/openai/v1',
      },
    });
  }

  async generateStructured<T extends z.ZodType>(
    userPrompt: string,
    systemPrompt: string,
    schema: T
  ): Promise<StructuredResult<z.infer<T>>> {
    try {
      const agent = createAgent({
        model: this.llmClient,
        tools: [],
        responseFormat: providerStrategy({ schema, strict: false }),
      });
      const messages = [
        new SystemMessage(systemPrompt),
        new HumanMessage(userPrompt),
      ];
      const data = await agent.invoke({ messages });

      return {
        success: true,
         data: data.structuredResponse as z.infer<T>,
      };
    } catch (error) {
      console.error('Erro Groq service', error);
      return {
        success: false, // ⬅️ CORRIGIDO (era `true` no catch)
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
