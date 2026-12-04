import { getSystemPrompt, getUserPromptTemplate, MessageSchema } from '../../prompts/v1/messageGenerator.ts';
import { GroqService } from '../../services/GroqService.ts';
import type { GraphState } from '../graph.ts';
import { AIMessage } from 'langchain';

export function createMessageGeneratorNode(llmClient: GroqService) {
    return async (state: GraphState): Promise<Partial<GraphState>> => {
        console.log(`💬 Generating response message...`);
        try {
            const hasSucceed = state.actionSuccess ? 'succeeded' : 'error';
            const scenario = `${state.intent ?? 'unknown'}_${hasSucceed}`;
            const details = {
                professionalName: state.professionalName,
                datetime: state.datetime,
                patientName: state.patientName,
                error: state.error
            };

            const systemPrompt = getSystemPrompt()
            const userPrompt = getUserPromptTemplate({ scenario, details });

            const result = await llmClient.generateStructured(
                userPrompt,
                systemPrompt,
                MessageSchema
            );
            // ⬅️ Discrimina a união: só depois de `result.success` ser true,
            //     o TS permite acessar `result.data`.
            if (!result.success) {
                console.error('❌ Error in messageGenerator node:', result.error);
                return {
                    messages: [
                        ...state.messages,
                        new AIMessage('Desculpe, ocorreu um erro ao processar sua solicitação.'),
                    ],
                };
            }

            const message = result.data.message;
            console.log(`💬 Generated message: ${message}`);

            return {
                messages: [
                    ...state.messages,
                    new AIMessage(message),   // ⬅️ bug extra: faltava ADICIONAR a mensagem gerada
                ],
            };
        } catch (error) {
            console.error('❌ Error in messageGenerator node:', error);
            return {
                messages: [
                    ...state.messages,
                    new AIMessage('An error occurred while processing your request.')
                ],
            };
        }
    };
}
