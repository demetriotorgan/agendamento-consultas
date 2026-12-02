import { ChatOpenAI } from "@langchain/openai";
import { config, type ModelConfig } from "../config.ts";
import { z } from "zod";
import { createAgent, HumanMessage, providerStrategy, SystemMessage } from "langchain";

export class OpenRouterService {
    private config: ModelConfig;
    private llmCliente: ChatOpenAI;

    constructor(configOverride?: ModelConfig) {
        this.config = configOverride ?? config;
        this.llmCliente = new ChatOpenAI({
            apiKey: this.config.apiKey,
            modelName: this.config.models[0],
            temperature: this.config.temperature,
            configuration: {
                baseURL: 'https://openrouter.ai/api/v1',
                defaultHeaders: {
                    'HTTP-Referer': this.config.httpReferer,
                    'X-Title': this.config.xTitle
                }
            },
            //aqui vai a conf do openRouter
            modelKwargs: {
                models: this.config.models,
                provider: this.config.provider
            }
        });
    }

    async generateStrutured<T extends z.ZodType>(userPrompt: string, systemPrompt: string, schema: T) {
        try {
            const agent = createAgent({
                model: this.llmCliente,
                tools: [],
                responseFormat: providerStrategy(schema)
            })
            const messages = [
                new SystemMessage(systemPrompt),
                new HumanMessage(userPrompt)
            ]
            const data = await agent.invoke({ messages });
            1;
            return {
                sucess: true,
                data: data.structuredResponse
            }
        } catch (error) {
            console.error('Erro OpenRaouter service', error);
            return {
                sucess: true,
                error: error instanceof Error ? error.message : String(error)
            }
        }
    }
}