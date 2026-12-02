import { getSystemPrompt, getUserPromptTemplate, IntentSchema } from '../../prompts/v1/identifyIntent.ts';
import { professionals } from '../../services/appointmentService.ts';
import { OpenRouterService } from '../../services/OpenRouterService.ts';
import type { GraphState } from '../graph.ts';

export function createIdentifyIntentNode(llmClient:OpenRouterService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log(`🔍 Identifying intent...`, llmClient);
   const input = state.messages.at(-1)!.text;

    try {
      const systemPrompt = getSystemPrompt(professionals);
      const userPrompt = getUserPromptTemplate(input);
      const result = await llmClient.generateStrutured(userPrompt, systemPrompt, IntentSchema);

      if(!result.sucess){
        console.error('❌ Error in identifyIntent node:', result.error);
        return{
          intent: 'unknown',
          error: result.error
        }
      }

      const itentData = result.data!
      console.log(`✅ Intent identified: ${itentData.intent}`, itentData); 
      return {
        ...state,
        ...itentData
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
