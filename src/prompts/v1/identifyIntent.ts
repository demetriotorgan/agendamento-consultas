import { z } from 'zod';

export const IntentSchema = z.object({
  intent: z.enum(['schedule', 'cancel', 'unknown']).describe('The user intent'),
  professionalId: z.number().optional().describe('ID of the medical professional'),
  professionalName: z.string().optional().describe(
    'Name of the medical professional (doctor) mentioned in the question. Do NOT put the patient name here.'
  ),
  datetime: z.string().describe(
    'Date and time of the appointment. REQUIRED for schedule/cancel. Preserve exactly as written (e.g., "amanhã às 16h").'
  ),
  patientName: z.string().describe(
    'Name of the patient (who is speaking). REQUIRED for schedule/cancel. Do NOT confuse with the doctor name.'
  ),
  reason: z.string().optional().describe(
    'Only the purpose/motive of the appointment (e.g., "check-up"). Never put patientName or datetime here.'
  ),
});


export type IntentData = z.infer<typeof IntentSchema>;

export const getSystemPrompt = (professionals: any[]) => {
  return JSON.stringify({
    role: 'Intent Classifier for Medical Appointments',
    task: 'Identify user intent and extract all appointment-related details',
    professionals: professionals.map(p => ({ id: p.id, name: p.name, specialty: p.specialty })),
    current_date: new Date()
    .toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo', hour12: false })
    .replace(' ', 'T') + '-03:00',
    rules: {
      schedule: {
        description: 'User wants to book/schedule a new appointment',
        keywords: ['schedule', 'book', 'appointment', 'I want to', 'make an appointment'],
        required_fields: ['professionalId', 'datetime', 'patientName'],
        optional_fields: ['reason']
      },
      cancel: {
        description: 'User wants to cancel an existing appointment',
        keywords: ['cancel', 'remove', 'delete', 'cancel my appointment'],
        required_fields: ['professionalId', 'datetime', 'patientName']
      },
      unknown: {
        description: 'Anything not related to scheduling or cancelling appointments',
        examples: ['weather questions', 'general info', 'unrelated queries']
      }
    },
    extraction_instructions: {
      professionalId: 'Match the professional name mentioned in the question to the ID from the professionals list. Use fuzzy matching.',
      professionalName: 'Nome do MÉDICO mencionado (ex.: "Dr. Alicio da Silva"). NÃO é o nome do paciente.',
      datetime: 'Convert relative dates (amanhã, sexta-feira, mês que vem, etc.) to ISO 8601 using current_date as reference. Keep the same timezone offset as current_date. Format: YYYY-MM-DDTHH:mm:ss-03:00.',
      patientName: 'Nome de QUEM FALA no texto (ex.: "sou Maria Santos", "me chamo João"). NÃO confunda com o nome do médico.',
      reason: 'Extract the reason/purpose for the appointment (only for scheduling)'
    },
    examples: [
      {
        input: 'Olá, sou Maria Santos e quero agendar com Dr. Alicio da Silva amanhã às 16h para um check-up',
        output: {
          intent: 'schedule',
          professionalId: 1,
          professionalName: 'Dr. Alicio da Silva',
          patientName: 'Maria Santos',
          datetime: '2026-12-04T16:00:00-03:00',       // ou o ISO, se preferir manter
          reason: 'check-up'
        }
      },
      {
        input: 'Cancele minha consulta com Dra. Ana Pereira hoje às 14h, me chamo João da Silva',
        output: {
          intent: 'cancel',
          professionalId: 2,
          professionalName: 'Dra. Ana Pereira',
          patientName: 'João da Silva',
          datetime: 'hoje às 14h'
        }
      },
      { input: 'Qual é a previsão do tempo hoje?', output: { intent: 'unknown', patientName: '', datetime: '' } }
    ]

  });
};

export const getUserPromptTemplate = (question: string) => {
  return JSON.stringify({
    question,
    instructions: [
      'Carefully analyze the question to determine the user intent',
      'Extract all relevant appointment details',
      "Convert dates and times to ISO 8601 format, using current_date as reference.",
      'Match professional names to their IDs',
      'For intents "schedule" and "cancel", ALWAYS fill professionalId, datetime, and patientName when they appear in the question.',
      'Never put the patient name or the datetime inside the reason field. reason contains only the purpose (e.g., "check-up").'
    ]
  });
};
