import { Router, type IRouter } from "express";
import { Readable } from "stream";
import {
  TranscribeAudioBody,
  RequestAudioUploadUrlBody,
} from "@workspace/api-zod";
import { transcribeAudio } from "../lib/transcription";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

router.post("/audio/transcribe", async (req, res): Promise<void> => {
  const parsed = TranscribeAudioBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const text = await transcribeAudio(
      parsed.data.audioBase64,
      parsed.data.mimeType,
    );
    res.json({ text });
  } catch (err) {
    req.log.error({ err }, "Transcription failed");
    res
      .status(500)
      .json({ error: "Não foi possível transcrever o áudio. Tente novamente." });
  }
});

router.post("/audio/upload-url", async (req, res): Promise<void> => {
  const parsed = RequestAudioUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const uploadUrl = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadUrl);
    const publicUrl = `/api/storage${objectPath}`;
    res.json({ uploadUrl, objectPath, publicUrl });
  } catch (err) {
    req.log.error({ err }, "Failed to issue upload URL");
    res.status(500).json({ error: "Falha ao gerar URL de upload." });
  }
});

router.get(
  "/storage/objects/*path",
  async (req, res): Promise<void> => {
    try {
      const raw = req.params.path;
      const wildcard = Array.isArray(raw) ? raw.join("/") : raw;
      const objectPath = `/objects/${wildcard}`;
      const file = await objectStorageService.getObjectEntityFile(objectPath);
      const response = await objectStorageService.downloadObject(file);
      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));
      if (response.body) {
        Readable.fromWeb(response.body as ReadableStream<Uint8Array>).pipe(res);
      } else {
        res.end();
      }
    } catch (err) {
      if (err instanceof ObjectNotFoundError) {
        res.status(404).json({ error: "Áudio não encontrado" });
        return;
      }
      req.log.error({ err }, "Error serving object");
      res.status(500).json({ error: "Falha ao servir áudio." });
    }
  },
);

export default router;
