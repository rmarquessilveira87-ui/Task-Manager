import OpenAI from "openai";
import { toFile } from "openai/uploads";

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

function pickFilename(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("webm")) return "audio.webm";
  if (lower.includes("ogg")) return "audio.ogg";
  if (lower.includes("mp4") || lower.includes("m4a")) return "audio.m4a";
  if (lower.includes("mpeg") || lower.includes("mp3")) return "audio.mp3";
  if (lower.includes("wav")) return "audio.wav";
  return "audio.webm";
}

export async function transcribeAudio(
  audioBase64: string,
  mimeType: string,
): Promise<string> {
  const client = getClient();
  const buffer = Buffer.from(audioBase64, "base64");
  const filename = pickFilename(mimeType);
  const file = await toFile(buffer, filename, { type: mimeType });
  const result = await client.audio.transcriptions.create({
    file,
    model: "gpt-4o-mini-transcribe",
    language: "pt",
  });
  return result.text ?? "";
}
