export type MessagingResult = {
  ok: boolean;
  error?: string;
};

export function emailEnabled(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL,
  );
}

export function whatsappEnabled(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_FROM,
  );
}

export function emailFrom(): string | null {
  return process.env.RESEND_FROM_EMAIL ?? null;
}

export function whatsappFrom(): string | null {
  return process.env.TWILIO_WHATSAPP_FROM ?? null;
}

export async function sendEmailMessage(args: {
  to: string;
  subject: string;
  body: string;
}): Promise<MessagingResult> {
  if (!emailEnabled()) {
    return {
      ok: false,
      error:
        "Envio de email ainda não está configurado. Conecte o serviço de email para liberar.",
    };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [args.to],
        subject: args.subject,
        text: args.body,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Resend error ${res.status}: ${text}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

function normalizeWhatsappAddress(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("whatsapp:")) return trimmed;
  return `whatsapp:${trimmed.startsWith("+") ? trimmed : `+${trimmed.replace(/\D/g, "")}`}`;
}

export async function sendWhatsappMessage(args: {
  to: string;
  body: string;
}): Promise<MessagingResult> {
  if (!whatsappEnabled()) {
    return {
      ok: false,
      error:
        "Envio de WhatsApp ainda não está configurado. Conecte o serviço para liberar.",
    };
  }
  try {
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const token = process.env.TWILIO_AUTH_TOKEN!;
    const from = normalizeWhatsappAddress(process.env.TWILIO_WHATSAPP_FROM!);
    const to = normalizeWhatsappAddress(args.to);
    const body = new URLSearchParams({ From: from, To: to, Body: args.body });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization:
            "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        },
        body,
      },
    );
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Twilio error ${res.status}: ${text}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
