# Tarefas por Voz

Gerenciador pessoal de tarefas em português, com foco em criar e concluir tarefas pela voz. Funciona no celular e no computador, em um único usuário (sem login).

## Visão geral

- Grave um áudio para criar uma nova tarefa. O áudio é transcrito automaticamente e a IA sugere título, anotações e prioridade.
- Também é possível criar tarefas digitando, pelo botão "Criar por escrito".
- Tarefas são organizadas por **Assuntos** (categorias) e podem envolver **Pessoas** (com email e WhatsApp).
- Cada tarefa pode ser concluída com um áudio de fechamento, e reaberta caso tenha sido concluída por engano.
- Envio de email (via Resend) e mensagens de WhatsApp (via Twilio) direto da tarefa ou do contato.

## Estrutura

### Telas principais
- **Tarefas (`/`)** — gravador de voz, botão "Criar por escrito", indicadores rápidos e lista filtrável (busca, status, assunto, pessoa).
- **Detalhe da tarefa (`/tarefas/:id`)** — editar, concluir por áudio, reabrir, excluir, enviar email/WhatsApp para os envolvidos. Exibe o áudio original, o áudio de conclusão e o histórico.
- **Assuntos (`/assuntos`)** — criar, renomear, excluir e ver quantas tarefas estão em cada assunto.
- **Pessoas (`/contatos`)** — cadastrar, editar e excluir pessoas com nome, email, WhatsApp, foto e anotações.

### Campos de uma tarefa
- **Título** — frase curta de ação.
- **Anotações** — descrição complementar.
- **Assunto** — obrigatório, escolhido entre os cadastrados.
- **Prioridade** — baixa, normal ou alta.
- **Data** — opcional, para futuro calendário.
- **Pessoas envolvidas** — múltiplas pessoas podem ser anexadas.

## Sugestões automáticas (IA)

Ao criar uma tarefa por áudio ou texto livre, o app envia o conteúdo para a API e recebe sugestões para:
- **Título** — sempre no infinitivo (ex.: "Revisar números do relatório com Ana").
- **Anotações** — resumo curto do que foi dito.
- **Prioridade** — alta apenas quando há urgência explícita ("urgente", "imediato", "hoje", "atrasado", "crítico"); caso contrário, normal.

Os campos Assunto, Data e Pessoas continuam sendo escolhidos manualmente para evitar sugestões erradas. Se a sugestão demorar mais de 8 segundos, o diálogo segue normalmente com o texto bruto no título.

## Estética

Inspirada em um caderno de couro — paleta marrom e off-white, tipografia Fraunces (títulos) + Inter (texto). Sem emojis.

## Como rodar

Os serviços são gerenciados pelo Replit como workflows:
- `artifacts/api-server: API Server` — backend Express na porta 8080.
- `artifacts/voice-tasks: web` — frontend Vite/React em `/`.

Variáveis de ambiente usadas:
- `DATABASE_URL` — Postgres do Replit.
- `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` — proxy de IA do Replit, usado para transcrever áudio e sugerir campos.
- `DEFAULT_OBJECT_STORAGE_BUCKET_ID`, `PRIVATE_OBJECT_DIR`, `PUBLIC_OBJECT_SEARCH_PATHS` — armazenamento dos áudios.
- `RESEND_API_KEY` (opcional) — habilita envio de email.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` (opcional) — habilitam envio de WhatsApp.

Quando as credenciais de Resend ou Twilio não estão configuradas, os botões correspondentes ficam desabilitados, mas o restante do app funciona normalmente.

## Ideias futuras

- Visualização em calendário usando o campo Data.
- Sugestão automática de Assunto, Pessoas e Data com gatilhos bem definidos.
- Histórico detalhado de conclusões e reaberturas por tarefa.
- Reprodução do áudio original direto na lista de tarefas.
