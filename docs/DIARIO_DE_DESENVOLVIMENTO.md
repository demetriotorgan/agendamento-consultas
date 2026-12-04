# Diário de desenvolvimento

Este diário registra a evolução do template até a aplicação funcional. Cada entrada deve separar o que foi planejado, o que foi alterado e o que foi efetivamente validado.

## Como registrar uma sessão

Copie este modelo para uma nova entrada no início de cada sessão de desenvolvimento:

```markdown
## AAAA-MM-DD — Título da sessão

### Objetivo
- 

### Trabalho realizado
- 

### Decisões e justificativas
- 

### Validação
- Comando:
- Resultado:

### Pendências / próximos passos
- 
```

## 2026-12-01 — Levantamento inicial do template

### Objetivo
- Mapear os principais componentes existentes e iniciar a documentação do projeto.

### Trabalho realizado
- Inventariados os scripts, configurações, API Fastify, grafo LangGraph, prompts, serviço em memória e teste E2E.
- Criado o [inventário técnico](./INVENTARIO.md).
- Atualizado o README para descrever este projeto de agendamento médico, em vez de uma estrutura de gerador de artigos que não corresponde aos arquivos presentes.

### Estado observado
- A rota `POST /chat` invoca o grafo e devolve seu estado.
- O nó `identifyIntent` ainda não classifica a mensagem nem define `intent`.
- Os nós de agendamento e cancelamento retornam sucesso simulado; não chamam o serviço em memória.
- Os prompts e a configuração OpenRouter existem, mas ainda não estão ligados aos nós.
- O teste E2E contém cenários de agendamento e cancelamento; validar `body.intent` depende da implementação de identificação e da inclusão desse campo na resposta.

### Validação
- Foi feita leitura estática dos arquivos listados no inventário.
- Nenhum teste foi executado como parte desta alteração, que foi somente documental.

### Pendências / próximos passos
- Decidir e documentar o contrato de entrada e saída de `POST /chat`.
- Implementar a identificação de intenção e testar o formato estruturado resultante.
- Integrar agendamento/cancelamento ao `AppointmentService`.
- Adicionar persistência e testes comportamentais conforme o escopo do produto for definido.

## 2026-12-01 — Primeira integração de intenção com OpenRouter

### Objetivo
- Conectar a classificação da intenção do usuário ao LLM via OpenRouter e validar o fluxo inicial de agendamento.

### Trabalho realizado
- Criado `src/services/OpenRouterService.ts`, usando `ChatOpenAI` com a URL da API OpenRouter e resposta estruturada com `providerStrategy` e schema Zod.
- Ligado o nó `identifyIntent` ao serviço do modelo; o prompt fornece a lista de profissionais e orienta a extração de intenção, profissional, data, paciente e motivo.
- Atualizado `buildAppointmentGraph` e a factory para receber as dependências do modelo e do serviço de agendamentos.
- Atualizado o cenário E2E de agendamento para verificar `intent === 'schedule'` e `actionSuccess === true`.
- Atualizadas as dependências LangChain/LangGraph e adicionada a dependência de desenvolvimento TypeScript.
- No estado revisado nesta sessão, `.env.example` consta como removido.

### Decisões e justificativas
- Usar resposta estruturada permite que o grafo encaminhe o fluxo com base em `intent`, em vez de depender de interpretação de texto livre.
- A configuração seleciona modelos OpenRouter que suportam o formato de resposta estruturado exigido pelo fluxo.
- A injeção do serviço de agendamento prepara o grafo para a integração real, mas os nós de agendamento e cancelamento ainda não o utilizam.

### Validação
- Comando: não informado nesta sessão.
- Resultado: conforme informado durante o desenvolvimento, o primeiro teste passou e o LLM identificou a intenção de agendamento. A asserção `actionSuccess` ainda não comprova a criação de um agendamento, pois o nó correspondente continua retornando sucesso simulado.
- O cenário E2E de cancelamento ainda verifica apenas o status HTTP; suas asserções de intenção e resultado permanecem comentadas.

### Pendências / próximos passos
- Corrigir o contrato de erro em `OpenRouterService`: o tratamento de exceção atualmente retorna `sucess: true`, o que pode fazer o nó interpretar uma falha como sucesso.
- Conectar `AppointmentService` aos nós de agendamento e cancelamento e validar criação, disponibilidade e cancelamento com testes comportamentais.
- Reforçar os testes de cancelamento e de intenção desconhecida; considerar uma forma determinística de testar o nó sem depender de chamadas reais ao LLM.
- Confirmar se a remoção de `.env.example` foi intencional e documentar as variáveis necessárias, incluindo `OPENROUTER_API_KEY`.

## 2026-12-03 — Segunda fase: migração para Groq e integração funcional dos nós

### Objetivo
- Concluir a migração do provedor de LLM de OpenRouter para Groq.
- Integrar os nós do LangGraph ao serviço de agendamentos.
- Melhorar a extração de intenção, os dados do paciente e a geração da resposta final.
- Ativar as asserções comportamentais de agendamento e cancelamento nos testes E2E.

### Trabalho realizado
- Substituído o `OpenRouterService` por `src/services/GroqService.ts`.
- Configurado o `ChatOpenAI` para utilizar o endpoint compatível com a API da Groq em `https://api.groq.com/openai/v1`.
- Configurado o modelo `qwen/qwen3.8-27b`, com temperatura `0.7`, e obtida a chave por `GROQ_API_KEY`.
- Alterado o contrato de `generateStructured` para uma união discriminada com `success: true | false`.
- Corrigido o retorno do bloco de exceção para `success: false`, evitando interpretar falhas como respostas válidas.
- Corrigido o retorno tipado de `structuredResponse` por meio de `data.structuredResponse as z.infer<T>`.
- Mantido `providerStrategy({ schema, strict: false })` para suportar campos opcionais e JSON Schema em modo best-effort da Groq.
- Atualizada a factory para instanciar `GroqService` e injetar `AppointmentService` no grafo.
- Atualizados os tipos da factory e do grafo para usar `GroqService`.
- Removidos os campos de configuração exclusivos do OpenRouter: `httpReferer`, `xTitle` e `provider`.
- Corrigido `console.assert` de `OPENROUTER_API_KEY` para `GROQ_API_KEY`.

### Evolução da identificação de intenção
- Ampliado `IntentSchema` para orientar a separação clara dos dados:
  - `intent`;
  - `professionalId`;
  - `professionalName`;
  - `datetime`;
  - `patientName`;
  - `reason`.
- Tornados `datetime` e `patientName` campos obrigatórios no contrato textual do schema.
- Reforçada a instrução de que `patientName` pertence a quem fala e `professionalName` pertence ao médico.
- Reforçada a instrução de que `reason` deve conter apenas o motivo da consulta.
- Alterada a referência de data relativa para o horário de São Paulo, em vez de `new Date().toISOString()`.
- Adicionados exemplos completos de agendamento e cancelamento ao prompt.
- Atualizadas as instruções para converter datas relativas em ISO 8601.
- Adicionados logs de diagnóstico no nó de identificação, incluindo prompts enviados e `structuredResponse` recebido.
- Corrigida a variável do retorno identificado de `itentData` para `intentData`.
- Atualizado o tratamento discriminado de sucesso e erro da resposta estruturada.

### Evolução do grafo e das ações
- O nó `identifyIntent` passou a receber `GroqService` e chamar `generateStructured`.
- O nó `schedule` passou a receber `AppointmentService` e validar os campos mínimos com Zod:
  - `professionalId`;
  - `datetime`;
  - `patientName`.
- Quando válidos, os dados passam a criar uma consulta por `bookAppointment(...)`.
- O resultado real foi incorporado ao estado em `appointmentData`, junto de `actionSuccess: true`.
- O nó `cancel` passou a receber `AppointmentService`, validar os campos mínimos e chamar `cancelAppointment(...)`.
- Os nós de agendamento e cancelamento passaram a retornar `actionSuccess`, `actionError` e dados relevantes sem espalhar estado desnecessariamente.
- O nó gerador de mensagens passou a receber `GroqService`.
- Construído o cenário de resposta baseado em intenção e sucesso da ação.
- A resposta gerada pelo modelo passou a ser adicionada às mensagens como `AIMessage`.
- Mantida uma resposta em português como fallback quando o provedor falha ou lança exceção.
- O grafo passou a injetar o mesmo `AppointmentService` nos nós de agenda e cancelamento.

### Evolução dos testes
- Removido texto duplicado do nome do médico na mensagem E2E de agendamento.
- Reativadas as asserções de cancelamento:
  - `body.intent === 'cancel'`;
  - `body.actionSuccess === true`.
- Mantidas as asserções HTTP 200 e de intenção no cenário de agendamento.
- O teste E2E de agendamento passou e comprovou a criação real em `appointmentData`.

### Validação executada
- Comando: `npm run test:e2e`
- Resultado: 2 testes executados; 1 passou e 1 falhou.
- Cenário de agendamento:
  - Resultado: **PASSOU**.
  - Intenção reconhecida como `schedule`.
  - Profissional: Dr. Alicio da Silva.
  - Paciente extraído: Maria Santos.
  - Data extraída: `2026-12-04T16:00:00-03:00`.
  - `actionSuccess: true`.
  - `appointmentData` confirmou o agendamento em memória.
- Cenário de cancelamento:
  - Resultado: **FALHOU** na asserção final `actionSuccess === true`.
  - Intenção reconhecida como `cancel`.
  - Profissional: Dra. Ana Pereira.
  - Paciente extraído: Joao da Silva.
  - Data extraída: `2026-12-03T14:00:00-03:00`.
  - O cancelamento retornou `Agendamento não encontrado para cancelamento`.
  - Causa observada: o teste tenta cancelar uma consulta criada em uma chamada anterior, mas essa consulta não corresponde ao horário ou aos dados usados na segunda chamada.
- A execução também encontrou `429 Request too large for model qwen/qwen3.8-27b` no limite de OTPM da Groq.
- O limite observado foi de 1000 tokens de saída por minuto, com uma solicitação estimada em 1216 tokens.
- Esse limite impactou a geração de mensagem, mas não impediu a fase de identificação do cenário de cancelamento.

### Arquivos novos ou removidos nesta fase
- Adicionado `src/services/GroqService.ts`.
- Removido `src/services/OpenRouterService.ts`.
- Adicionado o inventário não versionado `inventario-apontamento-medico-agendamento-medico.md`.
- Nenhuma remoção foi feita na documentação histórica do projeto.

### Estado atual confirmado
- A migração para Groq está funcional no cenário de agendamento.
- A extração de dados melhorou: paciente, médico, data e motivo chegam separadamente ao estado.
- Agendar consulta passou a criar um registro real no `AppointmentService` em memória.
- Cancelar consulta passou a validar e consultar o serviço real, mas o teste ainda não prepara uma reserva compatível.
- O fallback de erro do gerador de mensagens está ativo.
- O prompt de identificação usa campos atualmente grandes o suficiente para atingir o limite de tokens da Groq em algumas chamadas.

### Pendências / próximos passos
- Ajustar o teste de cancelamento para criar uma consulta com os mesmos profissional, paciente e data utilizados no cancelamento.
- Revisar o limite de output da Groq ou reduzir o tamanho dos prompts/schemas usados em cada chamada.
- Confirmar se o modelo deve continuar como `qwen/qwen3.8-27b` ou ser trocado por um modelo com limite adequado.
- Adicionar asserções sobre o estado do agendamento cancelado no `AppointmentService`.
- Cobrir o caso de cancelamento duplicado e o caso de cancelamento sem consulta existente.
- Avaliar testes unitários com cliente LLM injetado, evitando dependência de chamadas reais à Groq.
- Atualizar documentação de instalação para indicar `GROQ_API_KEY`, já que não há `.env.example` confirmado no estado atual.
- Remover logs extensivos de prompts e respostas somente após estabilizar os cenários.
