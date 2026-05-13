import { useCallback, useState } from "react";
import {
  requestAudioUploadUrl,
  transcribeAudio,
} from "@workspace/api-client-react";

export type AudioCapture = {
  text: string;
  audioObjectPath: string | null;
  audioUrl: string | null;
};

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onloadend = () => {
      const result = reader.result as string;
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

export function useAudioCapture() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const process = useCallback(
    async (
      blob: Blob,
      mimeType: string,
      opts: { persist?: boolean } = { persist: true },
    ): Promise<AudioCapture | null> => {
      setIsProcessing(true);
      setError(null);
      try {
        const audioBase64 = await blobToBase64(blob);
        const transcription = await transcribeAudio({
          audioBase64,
          mimeType,
        });
        let audioObjectPath: string | null = null;
        let audioUrl: string | null = null;
        if (opts.persist) {
          try {
            const upload = await requestAudioUploadUrl({
              mimeType,
              sizeBytes: blob.size,
            });
            const putRes = await fetch(upload.uploadUrl, {
              method: "PUT",
              headers: { "Content-Type": mimeType },
              body: blob,
            });
            if (putRes.ok) {
              audioObjectPath = upload.objectPath;
              audioUrl = upload.publicUrl;
            }
          } catch (uploadErr) {
            console.warn("Áudio não persistido:", uploadErr);
          }
        }
        return { text: transcription.text, audioObjectPath, audioUrl };
      } catch (err) {
        const msg =
          (err as Error)?.message ?? "Falha ao processar o áudio gravado.";
        setError(msg);
        return null;
      } finally {
        setIsProcessing(false);
      }
    },
    [],
  );

  return { process, isProcessing, error };
}
