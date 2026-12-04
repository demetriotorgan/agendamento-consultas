import { getSystemPrompt, getUserPromptTemplate, IntentSchema } from '../../prompts/v1/identifyIntent.ts';
import { professionals } from '../../services/appointmentService.ts';
import { GroqService } from '../../services/GroqService.ts';
import type { GraphState } from '../graph.ts';

export function createIdentifyIntentNode(llmClient: GroqService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log(`🔍 Identifying intent...`);
    const input = state.messages.at(-1)!.text;

    try {

      const systemPrompt = getSystemPrompt(professionals);
      const userPrompt = getUserPromptTemplate(input);
      console.log('🧪 SystemPrompt enviado:', systemPrompt);
      console.log('🧪 UserPrompt enviado:', userPrompt);
      console.log('🧩 Schema enviado ao Groq:', JSON.stringify(IntentSchema, null, 2));

      const result = await llmClient.generateStructured(userPrompt, systemPrompt, IntentSchema);

      if (!result.success) {
        console.error('❌ Error in identifyIntent node:', result.error);
        return {
          intent: 'unknown',
          error: result.error,
        };
      }

      // logo após o service chamar o Groq e receber o structuredResponse
      console.log('📦 RAW structuredResponse:', JSON.stringify(result, null, 2));

      const intentData = result.data; // ⬅️ sem `!`, sugar: já é não-nulo aqui
      console.log(`✅ Intent identified: ${intentData.intent}`, intentData);
      return {
        ...state,
        ...intentData,
      };
    } catch (error) {
      console.error('❌ Error in identifyIntent node:', error);
      return {
        ...state,
        intent: 'unknown',
        error: error instanceof Error ? error.message : 'Intent identification failed',
      };
    }
  };
}
