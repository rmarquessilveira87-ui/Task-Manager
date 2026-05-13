import OpenAI from "openai";

let cachedClient: OpenAI | null = null;

function getClient(): OpenAI {
  if (cachedClient) return cachedClient;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!baseURL || !apiKey) {
    throw new Error(
      "Replit AI Integrations for OpenAI not configured.",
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
  _subjects: SubjectOption[],
  _contacts: ContactOption[],
): Promise<SuggestionResult> {
  const client = getClient();
  const trimmed = text.trim();

  const system = `Você organiza tarefas pessoais em português brasileiro.
Receberá um texto livre (relato, transcrição de áudio ou anotação).
Devolva SEMPRE um JSON com este formato exato, sem markdown:

{
  "title": string,    // até 80 caracteres, frase curta no infinitivo ("Enviar...", "Ligar para...", "Revisar...")
  "notes": string,    // resumo organizado em 1-3 frases curtas em PT-BR; pode ficar vazio se o texto for muito curto
  "priority": "normal" | "high"   // use "high" SOMENTE se o texto trouxer urgência explícita ("urgente", "imediato", "agora", "hoje", "atrasado", "crítico"). Caso contrário "normal".
}

Regras de título:
- Sempre uma ação no infinitivo, mesmo que o texto descreva um evento. Ex.: "tive uma reunião com Ana sobre o relatório" -> "Acompanhar combinados da reunião com Ana sobre o relatório".
- Sem ponto final, sem aspas.

Regras de anotações:
- Resumo factual em PT-BR. Não invente nomes, datas ou números.
- Se o texto for trivial (ex.: "comprar pão"), notes pode ser "".`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    temperature: 0.1,
    messages: [
      { role: "system", content: system },
      { role: "user", content: trimmed },
    ],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(content);
  } catch {
    parsed = {};
  }

  const priorityRaw = String(parsed.priority ?? "normal").toLowerCase();
  const priority: "low" | "normal" | "high" =
    priorityRaw === "high" ? "high" : "normal";

  const title =
    typeof parsed.title === "string" && parsed.title.trim()
      ? parsed.title.replace(/[."]+$/g, "").slice(0, 200)
      : trimmed.slice(0, 80);

  return {
    title,
    notes: typeof parsed.notes === "string" ? parsed.notes : "",
    subjectId: null,
    suggestedSubjectName: null,
    priority,
    dueAt: null,
    contactIds: [],
  };
}
