# Inventário de Desenvolvimento — Apontamento Médico (Agendamento Médico)

> **Propósito deste documento:** preservar todo o contexto de desenvolvimento acumulado até o momento, para permitir a retomada do trabalho em chats futuros sem reconstruir o contexto ou repetir tarefas já concluídas.
>
> **Convenções de marcação usadas ao longo do texto:**
> - ✅ = **Fato confirmado** (visto em código, log de execução ou mensagem explícita)
> - 🔶 = **Inferência** (dedução razoável, ainda não verificada diretamente no código)
> - ⏳ = **Pendente / a confirmar** (não foi possível confirmar ou ainda não foi feito)

---

## 1. Visão geral da aplicação

- **Nome do projeto:** "Apontamento Médico" (também referenciado como "Agendamento Médico" — este é o nome da pasta raiz do projeto).
- **Propósito:** aplicação de atendimento/agendamento para consultas médicas. Recebe mensagens de usuários (pacientes) via HTTP e, através de um grafo LangGraph, identifica a intenção do usuário (agendar, cancelar ou desconhecida) e executa a ação correspondente.
- **Casos de uso observados nos testes E2E:**
  1. **Agendamento** — paciente solicita agendar consulta com profissional.
  2. **Cancelamento** — paciente solicita cancelar consulta existente.
- **Contexto de origem:** ✅ este repositório é o esqueleto de uma aplicação utilizada numa pós-graduação em engenharia de IA. 🔶 Trata-se de um **template/atividade de aula**, com várias partes a implementar.
- **Estado geral:** componentes principais existem (tipos, prompts, serviço em memória, grafo), mas o fluxo ainda não está funcional de ponta a ponta. A tarefa atual central é a **migração do LLM de OpenRouter para Groq**.

---

## 2. Tecnologias e estrutura do projeto

### 2.1 Tecnologias

| Componente | Uso |
| --- | --- |
| Node.js `>=24.10.0` | Execução de TypeScript com suporte a remoção de tipos |
| TypeScript | Tipagem estática; `noEmit` (sem geração de arquivos); resolução de módulos `bundler` |
| Fastify 5 | Servidor HTTP e rota de chat |
| LangChain / LangGraph | Mensagens e definição do grafo de atendimento (v1: `createAgent`) |
| Zod | Esquemas de validação (importado como `zod` e como `zod/v3`) |
| Groq | Provedor de LLM (substituiu o OpenRouter) |
| Modelo LLM | `qwen/qwen3.8-27b` |

### 2.2 Estrutura de arquivos (relevantes)

```
src/
├── index.ts                        # inicia o servidor na porta 3000
├── server.ts                       # app Fastify + rota POST /chat
├── config.ts                       # configuração do modelo (Groq)
├── graph/
│   ├── factory.ts                  # constrói o grafo (injetando dependências)
│   ├── graph.ts                    # estado do grafo + fluxo condicional
│   └── nodes/
│       ├── identifyIntentNode.ts    # classifica a intenção + extrai dados
│       ├── schedulerNode.ts         # agendamento (em desenvolvimento)
│       ├── cancellerNode.ts         # cancelamento
│       └── messageGeneratorNode.ts  # geração de resposta
├── prompts/
│   ├── v1/identifyIntent.ts         # schema + prompt de identificação
│   └── v1/messageGenerator.ts       # schema + prompt de resposta
└── services/
    ├── GroqService.ts               # serviço de LLM (Groq) — NOVO
    └── appointmentService.ts        # dados em memória (profissionais, reservas)
tests/
└── router.e2e.test.ts               # testes E2E (agendamento e cancelamento)
```

Arquivos de configuração: `package.json`, `tsconfig.json`, `langgraph.json`, `.env.example`, `.gitignore`.

---

## 3. Fluxos da aplicação

### 3.1 Fluxo de requisição (observado)

1. **`src/index.ts`** inicia o servidor na porta `3000`.
2. **`POST /chat`** (`src/server.ts`) valida que o corpo contenha `question` (string com pelo menos 10 caracteres) e constrói uma mensagem humana.
3. O servidor chama `graph.invoke()` com a mensagem.
4. **Nó `identifyIntent`** (`identifyIntentNode.ts`) chama o `GroqService` para classificar a intenção e extrair dados da mensagem.
5. **Roteamento condicional** (`graph.ts`): conforme a intenção, segue para `schedule`, `cancel` ou `message`.
6. **Nó de ação**: `schedulerNode` (agendar) ou `cancellerNode` (cancelar).
7. **Nó `message`** (`messageGeneratorNode.ts`) gera a resposta final.
8. O servidor retorna o estado como resposta HTTP.

### 3.2 Fluxo do grafo (definido em `graph.ts`)

```text
START → identifyIntent → schedule/cancel/message → message → END
```

A rota condicional do nó `identifyIntent` está definida assim (✅ código visto):

```ts
.addConditionalEdges(
  'identifyIntent',
  (state: GraphState): string => {
    if (state.error || !state.intent || state.intent === 'unknown') {
      return 'message';
    }
    console.log(`➡️  Routing based on intent: ${state.intent}`);
    return state.intent;
  },
  { schedule: 'schedule', cancel: 'cancel', message: 'message' }
)
```

### 3.3 Estado do grafo (schema Zod, em `graph.ts`)

```ts
const AppointmentStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),
  patientName: z.string().optional(),
  intent: z.enum(['schedule', 'cancel', 'unknown']).optional(),
  professionalId: z.number().optional(),
  professionalName: z.string().optional(),
  datetime: z.string().optional(),
  reason: z.string().optional(),
  actionSuccess: z.boolean().optional(),
  actionError: z.string().optional(),
  appointmentData: z.any().optional(),
  error: z.string().optional(),
});
export type GraphState = z.infer<typeof AppointmentStateAnnotation>;
```

---

## 4. Estado atual do desenvolvimento

### 4.1 O que já foi implementado / concluído ✅

1. **Migração de configuração (`config.ts`):** aponta para Groq, modelo `qwen/qwen3.8-27b`, `temperature: 0.7`, `apiKey: process.env.GROQ_API_KEY!`, modelos `['qwen/qwen3.8-27b']`. O `console.assert` foi corrigido para validar `GROQ_API_KEY`.
2. **`GroqService.ts` (novo):** serviço usando `ChatOpenAI` do `@langchain/openai` com `baseURL: 'https://api.groq.com/openai/v1'`, `createAgent` + `providerStrategy({ schema, strict: false })`.
3. **Contrato de retorno corrigido:** `StructuredResult<T>` com união discriminada (`success: true` / `success: false`), catch retornando `success: false` (antes estava `true`).
4. **Injeção de dependência no grafo:** `createSchedulerNode(appointmentService)` agora recebe o serviço.
5. **Identificação de intenção funcionando:** o fluxo identifica e roteia corretamente `intent: 'schedule'` e `intent: 'cancel'`.
6. **Correção do erro de tipagem do `structuredResponse`:** solucionado com cast `as z.infer<T>`.

### 4.2 Em andamento ⏳

- **`schedulerNode.ts`** — está em desenvolvimento **junto com o instrutor da aula**. O `bookAppointment()` ainda está **comentado**. O nó valida os campos obrigatórios, mas ainda não reserva consulta de verdade.
- O ponto exato de interrupção: **a validação do scheduler falha porque o `identifyIntent` ainda não extrai `datetime` e `patientName`**.

### 4.3 Comportamento atual dos testes (última execução confirmada ✅)

- **Teste de Schedule:** `body.intent === 'schedule'` (**PASSOU** — marco importante). A asserção `actionSuccess === true` **FALHOU** (`false !== true`), porque a validação rejeitou por falta de `datetime` e `patientName`.
- **Teste de Cancel:** **PASSOU** (`statusCode 200`), com `intent: 'cancel'`, `professionalId: 2`, `professionalName: 'Dra. Ana Pereira'`, `actionSuccess: true`.

### 4.4 Logs observados na última execução do teste (evidência)

```text
✅ Intent identified: schedule {
  intent: 'schedule',
  professionalId: 1,
  professionalName: 'Dr. Alicio da Silva',
  reason: 'check-up regular'
}
➡️  Routing based on intent: schedule
📅 Scheduling appointment...
❌ Validation failed: Appointment datetime is required, Patient name is required
```

Para o cancelamento, o modelo retornou:
```text
intent: 'cancel',
professionalId: 2,
professionalName: 'Dra. Ana Pereira',
reason: 'cancel my appointment with Dra. Ana Pereira today at 14h, my name is Joao da Silva'
```

🔍 **Observação importante:** no cancelamento, o modelo jogou a data/hora e o nome do paciente **dentro do campo `reason`**, indicando que o prompt/schema de `identifyIntent` ainda não orienta claramente a separação entre `reason`, `datetime` e `patientName`.

---

## 5. Decisões e requisitos registrados

### 5.1 Decisões técnicas (confirmadas)

1. **Migração OpenRouter → Groq:** manter `GroqService`, modelo `qwen/qwen3.8-27b` e `createAgent` com `providerStrategy({ schema, strict: false })` — corrigindo apenas o contrato de sucesso/erro.
2. **`strict: false` explícito** no `providerStrategy` (modo best-effort do Groq), necessário porque o schema tem campos opcionais.
3. **Contrato da união discriminada** no retorno do `GroqService`:
   ```ts
   export type StructuredResult<T> =
     | { success: true; data: T }
     | { success: false; error: string };
   ```
4. **Preferência pelo modelo de aula:** manter a refatoração próxima ao modelo da aula, corrigindo só o essencial para os testes passarem.
5. **Projeto dirigido a testes:** uso de `node:test` e `node:assert/strict` nos testes E2E.

### 5.2 Requisitos / regras de domínio

- **Schema de validação do scheduler** (`ScheduleRequiredFieldsSchema`, em `schedulerNode.ts`):
  ```ts
  const ScheduleRequiredFieldsSchema = z.object({
    professionalId: z.number({ required_error: 'Professional ID is required' }),
    datetime: z.string({ required_error: 'Appointment datetime is required' }),
    patientName: z.string({ required_error: 'Patient name is required' })
  });
  ```
- Para agendar, o `schedulerNode` **exige** obrigatoriamente: `professionalId`, `datetime` e `patientName`.
- **Validação da rota:** `question` deve ter pelo menos 10 caracteres.

### 5.3 Comandos relevantes

- `npm test` — testes (carregam `.env`).
- `npm run test:e2e` — testes E2E. Na última execução, o script era:
  ```bash
  node --inspect --env-file .env --test tests/**/*e2e.test.ts
  ```
  ⚠️ **Atenção:** o uso de `--inspect` com `--test` gera um aviso e força concurrency 1.

---

## 6. Problemas e soluções

### 6.1 Bugs corrigidos (✅ todos solucionados)

| # | Problema | Causa | Correção aplicada |
| --- | --- | --- | --- |
| 1 | Contrato de erro invertido — `catch` retornava `success: true` | Erro no contrato antigo do `GroqService` | Alterado para `success: false` no `catch` |
| 2 | Erro de tipagem: `Type 'Record<string, any>' is not assignable to type 'output<T>'` | `createAgent` não propaga o tipo do schema genérico `T` para o retorno | Cast: `data.structuredResponse as z.infer<T>` |
| 3 | Erro de injeção de dependência: `Expected 1 arguments, but got 0` em `schedulerNode.ts(11, 37)` | `createSchedulerNode()` era chamado sem argumento no `graph.ts` | `.addNode('schedule', createSchedulerNode(appointmentService))` |
| 4 | Erro 400 do Groq: `invalid JSON schema ... required must include datetime, patientName, professionalId, professionalName, reason` | LangChain JS PR #9729 mudou o default do `providerStrategy` para `strict: true`, ativando o strict mode do Groq (exige todos os campos em `required` + `additionalProperties: false`) | `providerStrategy({ schema, strict: false })` |
| 5 | Erro de TS: `Expected 1 arguments, but got 2` ao tentar `providerStrategy(schema, { strict: false })` | API TS aceita **um único argumento** (não dois) | Usar options object: `providerStrategy({ schema, strict: false })` |
| 6 | `Assertion failed: OPENROUTER_API_KEY is not set` no log | O `console.assert` do `config.ts` ainda validava a variável antiga do OpenRouter | Trocado para `GROQ_API_KEY` |

### 6.2 Problema em aberto ⏳

- **O `identifyIntent` não extrai `datetime` nem `patientName`** da mensagem do usuário, fazendo a validação do scheduler falhar. **Não é bug do `schedulerNode`** — é um gap de extração a montante (na etapa de identificação).
- **Sintoma secundário:** no caso de cancelamento, o modelo despejou hora e nome dentro do campo `reason`, indicando que o prompt não separa semanticamente `reason`, `datetime` e `patientName`.

### 6.3 Solução alternativa considerada (não aplicada)

- **`toolStrategy(schema)`** — alternativa ao `providerStrategy` usando function calling (suportado por mais modelos, incluindo `qwen3.8`). Só deve ser usada se `structuredResponse` vier vazio ou se o `providerStrategy` falhar por falta de suporte nativo. 🔶 O próprio LangChain prefere `ToolStrategy` para provedores fora da lista nativa.

---

## 7. Tarefas pendentes e próximos passos

### Prioridade alta

1. **Implementar/revisar o `identifyIntent`** (`src/prompts/v1/identifyIntent.ts` + `identifyIntentNode.ts`) para extrair `datetime` e `patientName`, e orientar o modelo a separar `reason`, `datetime` e `patientName`. ⏳ **O conteúdo atual do arquivo `identifyIntent.ts` ainda não foi revisado em detalhe.**
2. **Rodar `npm run test:e2e`** para validar que `actionSuccess === true` no teste de Schedule.

### Prioridade média

3. **Implementar o `bookAppointment()`** no `schedulerNode.ts` (atualmente comentado), conectando ao `appointmentService`.
4. **Adicionar asserção sobre `appointmentData`** para verificar que a consulta foi realmente agendada (o teste atual só checa `actionSuccess`).

### Prioridade baixa

5. **Descomentar/ajustar as asserções de cancelamento** no teste E2E (intenção e sucesso), hoje comentadas.
6. **Limpar ruído:** verificar se ainda há referências a `OPENROUTER_API_KEY` em outros pontos do código (ex.: `.env.example`, `package.json`, `.gitignore`).

---

## 8. Instruções para retomar o trabalho

**Em um chat futuro, o primeiro passo é:**

1. **Confirmar o estado do `schedulerNode.ts`** — se o instrutor já implementou ou não o `bookAppointment()`.
2. **Revisar `src/prompts/v1/identifyIntent.ts`** (schema + prompt) — este é o arquivo-chave para resolver a falha atual no teste de Schedule.
3. **Rodar os testes para reproduzir o estado:**
   ```bash
   npm run test:e2e
   ```
4. **Verificar se o `.env` está configurado** com `GROQ_API_KEY` (prefixo `gsk_`).

**Checklist de verificação inicial:**
- `config.ts` deve ter `GROQ_API_KEY` no `console.assert` e usar `qwen/qwen3.8-27b`.
- `GroqService.ts` deve usar `providerStrategy({ schema, strict: false })`.
- `graph.ts` deve ter `.addNode('schedule', createSchedulerNode(appointmentService))`.
- O teste de Schedule já deve passar na asserção `intent === 'schedule'`.

---

## 9. Informações desconhecidas ou a confirmar ⏳

1. **Conteúdo atual de `src/prompts/v1/identifyIntent.ts`** (schema + instruções + exemplos) — não foi colado nesta conversa; essencial para a próxima correção.
2. **Conteúdo atual de `identifyIntentNode.ts`** — sabemos os logs (`🔍 Identifying intent...`, `✅ Intent identified`, `❌ Error in identifyIntent node`), mas não o código completo final.
3. **Conteúdo de `cancellerNode.ts` e `messageGeneratorNode.ts`** — não foram colados; apenas os logs observados.
4. **Conteúdo de `factory.ts`** — 🔶 inferido, não confirmado diretamente.
5. **API completa do `appointmentService.ts`** — sabe-se apenas que lista profissionais e oferece operações em memória (disponibilidade, reservar, cancelar); o código não foi colado.
6. **Se ainda há referências a `OPENROUTER_API_KEY`** em arquivos de configuração além do já corrigido `config.ts`.
7. **Versão exata do LangChain (`langchain`) e do `@langchain/openai`** instalados — não confirmada; relevante porque o PR #9729 (default `strict: true`) depende da versão.
8. **Conteúdo das asserções comentadas no teste de Cancelamento** — inferidas como comentadas; não confirmado o texto exato.