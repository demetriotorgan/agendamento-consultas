export type ModelConfig = {
  apiKey: string;
  httpReferer: string;
  xTitle: string;

  provider: {
    sort: {
      by: string;
      partition: string;
    };
  };

  models: string[];
  temperature: number;
};

console.assert(process.env.OPENROUTER_API_KEY, 'OPENROUTER_API_KEY is not set in environment variables');

//Importante o modelo usado deve retornar a resposta no formato JSON, caso contrário o fluxo de agendamento não funcionará corretamente.
//O modelo deve possuir o Supported parameters: "response_format" e "response_format_instructions" para que o LangChain possa gerar a resposta no formato correto.
export const config: ModelConfig = {
  apiKey: process.env.OPENROUTER_API_KEY!,
  httpReferer: '',
  xTitle: 'IA Devs - Prompt Chaining Article Generator',
  models: [
    'nvidia/nemotron-3.5-super-vl:free',
    'liquid/lfm-3-1.7b:free'    
  ],
  provider: {
    sort: {
      by: 'throughput', // Route to model with highest throughput (fastest response)
      partition: 'none',
    },
  },
  temperature: 0.7,
};
