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
