# Agendamento Médico

Template inicial para um sistema de agendamento médico com Node.js, TypeScript, Fastify e LangGraph. O repositório oferece uma estrutura para evoluir o projeto; os fluxos de identificação de intenção, agendamento e cancelamento ainda não estão implementados por completo.

## Requisitos

- Node.js `>=24.10.0`
- npm
- Uma chave OpenRouter para futuras integrações com o modelo de linguagem

## Começando

```bash
npm install
cp .env.example .env
```

Edite `.env` e configure `OPENROUTER_API_KEY` com uma chave válida quando for integrar o modelo. Não compartilhe nem versione esse arquivo.

## Comandos

```bash
npm run dev       # inicia a API em modo de observação
npm start         # inicia a API
npm test          # executa os testes
npm run test:e2e  # executa os testes E2E
```

Os scripts que usam `--env-file .env` requerem que o arquivo `.env` exista. Para executar isoladamente o teste de rota sem carregar esse arquivo:

```bash
node --test tests/router.e2e.test.ts
```

## Estrutura

- `src/server.ts`: cria a API Fastify e registra `POST /chat`.
- `src/graph/`: define o estado e o fluxo de atendimento no LangGraph.
- `src/prompts/v1/`: contém esquemas e instruções para intenção e mensagens.
- `src/services/appointmentService.ts`: mantém uma implementação em memória de profissionais e agendamentos.
- `tests/`: contém o teste E2E da rota de chat.
- `docs/`: inventário técnico e diário de desenvolvimento.

Veja o [inventário do projeto](./docs/INVENTARIO.md) para a descrição dos componentes e seu estado atual, e o [diário de desenvolvimento](./docs/DIARIO_DE_DESENVOLVIMENTO.md) para acompanhar decisões, mudanças e validações.

## Estado do template

A aplicação ainda é um ponto de partida, não um sistema de agendamento pronto para uso. Os nós do grafo atualmente preservam o estado ou retornam resultados simulados; os prompts e o serviço de agendamentos ainda não estão conectados ao fluxo. O diário registra essas limitações como itens para desenvolvimento futuro.
