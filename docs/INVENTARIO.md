# Inventário do projeto

## Visão geral

Este repositório é o esqueleto de uma aplicação de atendimento para agendamentos médicos. A API recebe mensagens por HTTP e encaminha o estado para um grafo LangGraph. Há tipos, prompts e uma base de serviço em memória, mas os componentes ainda não formam um fluxo funcional completo.

## Tecnologias e configuração

| Componente | Uso atual |
| --- | --- |
| Node.js `>=24.10.0` | Execução de TypeScript com suporte a remoção de tipos. |
| TypeScript | Tipagem estática; compilação configurada sem geração de arquivos (`noEmit`). |
| Fastify 5 | Servidor HTTP e rota de chat. |
| LangChain / LangGraph | Mensagens e definição do grafo de atendimento. |
| Zod | Esquemas de validação de dados e do estado do grafo. |
| OpenRouter | Dependência e configuração preparadas, ainda não conectadas aos nós atuais. |

## Mapa de arquivos

```text
.
├── docs/
│   ├── DIARIO_DE_DESENVOLVIMENTO.md
│   └── INVENTARIO.md
├── src/
│   ├── config.ts
│   ├── index.ts
│   ├── server.ts
│   ├── graph/
│   │   ├── factory.ts
│   │   ├── graph.ts
│   │   └── nodes/
│   │       ├── cancellerNode.ts
│   │       ├── identifyIntentNode.ts
│   │       ├── messageGeneratorNode.ts
│   │       └── schedulerNode.ts
│   ├── prompts/
│   │   └── v1/
│   │       ├── identifyIntent.ts
│   │       └── messageGenerator.ts
│   └── services/
│       └── appointmentService.ts
├── tests/
│   └── router.e2e.test.ts
├── .env.example
├── langgraph.json
├── package.json
└── tsconfig.json
```

## Componentes

### Inicialização e API

- [`src/index.ts`](../src/index.ts): cria o servidor e o escuta na porta `3000`.
- [`src/server.ts`](../src/server.ts): cria a aplicação Fastify e registra `POST /chat`. Valida que `question` seja uma string de pelo menos 10 caracteres, invoca o grafo e devolve o estado retornado.

### Grafo de atendimento

- [`src/graph/factory.ts`](../src/graph/factory.ts): expõe a função que constrói o grafo, usada pela API.
- [`src/graph/graph.ts`](../src/graph/graph.ts): define o estado (mensagens, intenção, dados da consulta e resultado da ação) e o fluxo condicional:

  ```text
  START → identifyIntent → schedule/cancel/message → message → END
  ```

- `src/graph/nodes/identifyIntentNode.ts`: ponto de extensão para classificar a mensagem. Atualmente lê a mensagem, mas não extrai nem define a intenção.
- `src/graph/nodes/schedulerNode.ts`: ponto de extensão do agendamento. Atualmente retorna `actionSuccess: true` sem reservar horário.
- `src/graph/nodes/cancellerNode.ts`: ponto de extensão do cancelamento. Atualmente retorna `actionSuccess: true` sem cancelar uma consulta.
- `src/graph/nodes/messageGeneratorNode.ts`: ponto de extensão da resposta. Atualmente mantém as mensagens recebidas sem gerar uma resposta nova.

### Prompts e regras do domínio

- `src/prompts/v1/identifyIntent.ts`: define um esquema Zod e instruções/exemplos para classificar agendamento, cancelamento ou intenção desconhecida.
- `src/prompts/v1/messageGenerator.ts`: define o esquema e instruções para mensagens ao paciente.
- `src/services/appointmentService.ts`: lista profissionais e oferece operações em memória para consultar disponibilidade, reservar e cancelar. Os dados não são persistidos e o serviço ainda não é chamado pelos nós atuais.

### Testes

- [`tests/router.e2e.test.ts`](../tests/router.e2e.test.ts): faz requisições in-process para `POST /chat` nos cenários de agendamento e cancelamento. As asserções de status HTTP verificam `200`; asserções sobre intenção e sucesso dependem de o grafo retornar esses campos.
- Os testes de integração configurados por `npm test` e `npm run test:e2e` carregam `.env`; é necessário criar o arquivo a partir de `.env.example`.

### Configuração e dependências

- `.env.example`: modelo de variáveis, incluindo `OPENROUTER_API_KEY` e opções LangSmith.
- `src/config.ts`: tipa as opções do modelo e define o modelo OpenRouter escolhido. Essa configuração ainda não está sendo consumida pelo fluxo atual.
- `package.json`: dependências, versão requerida de Node e comandos de execução/teste.
- `tsconfig.json`: configuração TypeScript estrita, com resolução de módulos `bundler` e `noEmit`.
- `langgraph.json`: aponta para o grafo `medical_appointments` e para `.env`.
- `.gitignore`: exclui dependências, arquivos de ambiente e saídas locais.

## Fluxo atual da requisição

1. `src/index.ts` inicia o servidor na porta `3000`.
2. `POST /chat` valida o corpo e constrói uma mensagem humana.
3. O servidor chama `graph.invoke()` com a mensagem.
4. O nó de identificação atualmente não define `intent`; por isso, o ramo condicional escolhe o nó de mensagem.
5. O nó de mensagem devolve o estado sem criar uma resposta de assistente.
6. O servidor retorna esse estado como resposta HTTP.

## Limitações conhecidas e próximos passos

- Implementar identificação de intenção e extração dos dados com o modelo, usando os prompts e esquemas já definidos.
- Conectar os nós de agendamento/cancelamento ao `AppointmentService` e propagar erros/resultados corretamente.
- Gerar uma resposta final ao paciente e decidir/documentar o formato público da resposta da API.
- Fortalecer os testes para validar conteúdo e efeitos no serviço, além do status HTTP.
- Avaliar persistência, validação de configuração e segurança antes de uso real.
