# Tarefas por Voz

Brazilian Portuguese (PT-BR) personal task manager with voice-first capture.
Single user, no login. App at `/`. All UI copy in Portuguese. No emojis.

## Architecture
- `artifacts/voice-tasks` — React + Vite frontend (port 21130, served at `/`).
- `artifacts/api-server` — Express API at `/api/*` (port 8080).
- `lib/api-spec` — OpenAPI source of truth. Codegen produces `lib/api-zod`, `lib/api-client-react`.
- `lib/db` — Drizzle ORM (Postgres). Tables: `subjects`, `contacts`, `tasks`,
  `task_contacts`, `messages`. Schema changes go through `pnpm --filter @workspace/db run push`.

## Voice flow
1. Browser records via MediaRecorder (`useVoiceRecorder` hook).
2. Audio blob → base64 → `POST /api/audio/transcribe` (uses Replit AI
   Integrations OpenAI proxy, model `gpt-4o-mini-transcribe`, language `pt`).
3. Optional persistent storage: `POST /api/audio/upload-url` returns a signed
   upload URL plus `objectPath`; the client PUTs the blob; the path is stored
   on the task and served back through `GET /api/storage/objects/*`.

## Messaging
- Email via Resend (env: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`).
- WhatsApp via Twilio (env: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
  `TWILIO_WHATSAPP_FROM`).
- `GET /api/messaging/status` reports which channels are configured. Endpoints
  fail gracefully and log every send attempt to the `messages` table.

## User preferences
- Language: Portuguese (PT-BR) only.
- No emojis anywhere in the UI or copy.
- No authentication — single trusted user.
- Visual identity: warm, calm, leather-bound notebook (deep browns, off-whites).
