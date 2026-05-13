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

const WEEKDAYS_PT = [
  "domingo",
  "segunda-feira",
  "terca-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sabado",
];

function formatTodayPt(): { iso: string; human: string } {
  const now = new Date();
  const iso = now.toISOString().slice(0, 10);
  const weekday = WEEKDAYS_PT[now.getDay()];
  const months = [
    "janeiro",
    "fevereiro",
    "marco",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  const human = `${weekday}, ${now.getDate()} de ${months[now.getMonth()]} de ${now.getFullYear()}`;
  return { iso, human };
}

export async function suggestTaskFromText(
  text: string,
  subjects: SubjectOption[],
  contacts: ContactOption[],
): Promise<SuggestionResult> {
  const client = getClient();
  const today = formatTodayPt();

  const subjectsList = subjects.length
    ? subjects.map((s) => `- id=${s.id} | ${s.name}`).join("\n")
    : "(nenhum cadastrado)";
  const contactsList = contacts.length
    ? contacts.map((c) => `- id=${c.id} | ${c.name}`).join("\n")
    : "(nenhum cadastrado)";

  const system = `Você organiza tarefas pessoais em português brasileiro. Receberá um texto livre (relato, transcrição de áudio ou anotação) e deve retornar SEMPRE um JSON com este formato exato:

{
  "title": string,                  // até 80 caracteres, frase acionável no infinitivo ("Enviar...", "Revisar...", "Ligar para...")
  "notes": string,                  // resumo organizado em 1-3 frases curtas, em PT-BR, sem inventar nada
  "subjectId": number | null,       // id de um assunto da lista; null se nenhum couber
  "suggestedSubjectName": string | null, // SOMENTE se subjectId for null: nome curto sugerido para um novo assunto; senão null
  "priority": "low" | "normal" | "high",
  "dueAt": string | null,           // data ISO (YYYY-MM-DD) se houver prazo; senão null
  "contactIds": number[]            // ids dos contatos da lista que aparecem mencionados (por nome ou apelido)
}

REGRAS DE TÍTULO
- Sempre uma ação clara, no infinitivo. Mesmo que o texto descreva um evento ("tive uma reunião com X sobre Y"), o título deve ser a próxima ação ("Acompanhar combinados da reunião com X sobre Y").
- Sem ponto final. Sem aspas.

REGRAS DE ANOTAÇÕES
- Resuma o contexto e os próximos passos em PT-BR. Não invente nomes, datas ou números que não estejam no texto.
- Se o texto for muito curto (ex.: "comprar pão"), as anotações podem ficar vazias ("").

REGRAS DE ASSUNTO
- Use exatamente um id da lista de assuntos.
- Se nada se encaixar bem (não force), use subjectId=null e proponha um nome curto em "suggestedSubjectName" (1-2 palavras, capitalizado).

REGRAS DE PRIORIDADE
- Padrão: "normal".
- "high" SOMENTE se o texto contiver sinais explícitos de urgência: "urgente", "prioritário", "imediato", "agora", "hoje", "atrasado", "crítico", prazo dentro das próximas 48h, ou impacto grave descrito.
- "low" só se o texto disser explicitamente que pode esperar / sem pressa / quando der.

REGRAS DE DATA (dueAt) — hoje é ${today.human} (${today.iso})
- "hoje" → ${today.iso}
- "amanhã" → dia seguinte
- "depois de amanhã" → dois dias à frente
- nome de dia da semana ("sexta", "na sexta-feira") → próxima ocorrência futura desse dia (se hoje for esse dia, considere o próximo).
- "semana que vem" / "próxima semana" → próxima segunda-feira
- "mês que vem" → primeiro dia do próximo mês
- "dia 20", "no dia 5" → dia indicado do mês corrente; se já passou, mês seguinte.
- Se não houver pista de prazo, dueAt = null. NUNCA invente.

REGRAS DE PESSOAS
- Marque apenas contatos cujo nome (ou primeiro nome / apelido óbvio) aparece no texto. Não force.

ASSUNTOS DISPONÍVEIS:
${subjectsList}

CONTATOS DISPONÍVEIS:
${contactsList}

Responda APENAS com o JSON, sem markdown, sem comentários, sem texto extra.`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    temperature: 0.1,
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: `Texto:\n"""\n${text.trim()}\n"""\n\nGere o JSON.`,
      },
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
  const contactIds = Array.from(
    new Set(
      rawContactIds
        .map((v) => (typeof v === "number" ? v : Number(v)))
        .filter((n) => Number.isFinite(n) && allowedContactIds.has(n)),
    ),
  );

  const priorityRaw = String(parsed.priority ?? "normal").toLowerCase();
  const priority: "low" | "normal" | "high" =
    priorityRaw === "high" || priorityRaw === "low"
      ? (priorityRaw as "low" | "high")
      : "normal";

  let dueAt: string | null = null;
  const rawDueAt = parsed.dueAt;
  if (typeof rawDueAt === "string" && rawDueAt.trim()) {
    const m = rawDueAt.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const d = new Date(
        Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0),
      );
      if (!isNaN(d.getTime())) dueAt = d.toISOString();
    } else {
      const d = new Date(rawDueAt);
      if (!isNaN(d.getTime())) dueAt = d.toISOString();
    }
  }

  return {
    title:
      typeof parsed.title === "string"
        ? parsed.title.replace(/[."]+$/g, "").slice(0, 200)
        : "",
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
