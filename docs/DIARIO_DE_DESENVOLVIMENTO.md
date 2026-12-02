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
