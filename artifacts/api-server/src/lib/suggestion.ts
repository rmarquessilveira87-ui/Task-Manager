import OpenAI from "openai";

let cachedClient: OpenAI | null = null;

function getClient(): OpenAI {
  if (cachedClient) return cachedClient;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!baseURL || !apiKey) {
    throw new Error(
      "Replit AI Integrations for OpenAI not configured (AI_INTEGRATIONS_OPENAI_BASE_URL / AI_INTEGRATIONS_OPENAI_API_KEY).",
    );
  }
  cachedClient = new OpenAI({ baseURL, apiKey });
  return cachedClient;
}

export interface SubjectOption {
  id: number;
  name: string;
}

export interface ContactOption {
  id: number;
  name: string;
}

export interface SuggestionResult {
  title: string;
  notes: string;
  subjectId: number | null;
  suggestedSubjectName: string | null;
  priority: "low" | "normal" | "high";
  dueAt: string | null;
  contactIds: number[];
}

export async function suggestTaskFromText(
  text: string,
  subjects: SubjectOption[],
  contacts: ContactOption[],
): Promise<SuggestionResult> {
  const client = getClient();
  const today = new Date().toISOString().slice(0, 10);

  const subjectsList = subjects
    .map((s) => `- id ${s.id}: ${s.name}`)
    .join("\n");
  const contactsList = contacts
    .map((c) => `- id ${c.id}: ${c.name}`)
    .join("\n");

  const system = `Você é um assistente que organiza tarefas pessoais em português brasileiro.
Receberá um texto livre (transcrição de áudio ou texto digitado) descrevendo algo que aconteceu, uma reunião, ou uma tarefa a ser feita.
Sua função é interpretar o contexto e devolver um JSON com sugestões de campos para uma tarefa.

Regras:
- "title": frase curta e acionável (no máximo 80 caracteres) resumindo o que precisa ser feito. Se o texto descreve apenas um evento, formule um título de acompanhamento (ex.: "Acompanhar combinados da reunião com X").
- "notes": resumo organizado do que foi dito, em português, em poucas linhas. Reescreva com clareza, sem inventar fatos.
- "subjectId": escolha o id do assunto mais adequado dentre a lista. Se nenhum couber bem, devolva null e proponha um nome em "suggestedSubjectName". Caso contrário, "suggestedSubjectName" deve ser null.
- "priority": "normal" por padrão. Use "high" apenas quando o texto indicar urgência, prazo apertado, palavra como "urgente", "prioritário", "imediato", "hoje", ou impacto crítico. Use "low" só quando o texto indicar que pode esperar.
- "dueAt": data ISO 8601 (YYYY-MM-DD) se o texto mencionar uma data ou prazo (ex.: "amanhã", "sexta", "dia 20", "próxima semana"). Caso contrário, null. Hoje é ${today}.
- "contactIds": ids dos contatos citados pelo nome no texto. Vazio se nenhum for mencionado.

Responda APENAS com JSON válido, sem markdown, sem comentários.

Assuntos disponíveis:
${subjectsList || "(nenhum)"}

Contatos disponíveis:
${contactsList || "(nenhum)"}`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    temperature: 0.2,
    messages: [
      { role: "system", content: system },
      { role: "user", content: text },
    ],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(content);
  } catch {
    parsed = {};
  }

  const allowedSubjectIds = new Set(subjects.map((s) => s.id));
  const allowedContactIds = new Set(contacts.map((c) => c.id));

  const rawSubjectId = parsed.subjectId;
  const subjectId =
    typeof rawSubjectId === "number" && allowedSubjectIds.has(rawSubjectId)
      ? rawSubjectId
      : null;

  const rawContactIds = Array.isArray(parsed.contactIds)
    ? (parsed.contactIds as unknown[])
    : [];
  const contactIds = rawContactIds
    .filter((v): v is number => typeof v === "number")
    .filter((id) => allowedContactIds.has(id));

  const priorityRaw = String(parsed.priority ?? "normal").toLowerCase();
  const priority: "low" | "normal" | "high" =
    priorityRaw === "high" || priorityRaw === "low"
      ? (priorityRaw as "low" | "high")
      : "normal";

  let dueAt: string | null = null;
  const rawDueAt = parsed.dueAt;
  if (typeof rawDueAt === "string" && rawDueAt.trim()) {
    const d = new Date(rawDueAt);
    if (!isNaN(d.getTime())) dueAt = d.toISOString();
  }

  return {
    title: typeof parsed.title === "string" ? parsed.title.slice(0, 200) : "",
    notes: typeof parsed.notes === "string" ? parsed.notes : "",
    subjectId,
    suggestedSubjectName:
      subjectId === null && typeof parsed.suggestedSubjectName === "string"
        ? parsed.suggestedSubjectName
        : null,
    priority,
    dueAt,
    contactIds,
  };
}
