import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { useAudioCapture } from "@/hooks/use-audio-upload";
import { useToast } from "@/hooks/use-toast";
import {
  useCompleteTask,
  getGetTaskQueryKey,
  getListTasksQueryKey,
  getGetOverviewSummaryQueryKey,
  getGetRecentActivityQueryKey,
  getGetUpcomingTasksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: number;
}

export function CompleteTaskDialog({ open, onOpenChange, taskId }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const completeTask = useCompleteTask();
  const audio = useAudioCapture();
  const [note, setNote] = useState("");
  const [audioObjectPath, setAudioObjectPath] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNote("");
      setAudioObjectPath(null);
      setAudioUrl(null);
    }
  }, [open]);

  const handleRecording = async (blob: Blob, mimeType: string) => {
    const result = await audio.process(blob, mimeType, { persist: true });
    if (result) {
      setNote((prev) =>
        prev.trim() ? `${prev.trim()}\n${result.text}` : result.text,
      );
      setAudioObjectPath(result.audioObjectPath);
      setAudioUrl(result.audioUrl);
    } else {
      toast({
        title: "Não foi possível transcrever o áudio",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    try {
      await completeTask.mutateAsync({
        id: taskId,
        data: {
          note: note.trim() ? note.trim() : undefined,
          audioObjectPath: audioObjectPath ?? undefined,
        },
      });
      toast({ title: "Tarefa concluída" });
      queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(taskId) });
      queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      queryClient.invalidateQueries({
        queryKey: getGetOverviewSummaryQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getGetRecentActivityQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getGetUpcomingTasksQueryKey(),
      });
      onOpenChange(false);
    } catch {
      toast({ title: "Erro ao concluir", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Concluir tarefa</DialogTitle>
          <DialogDescription>
            Grave um áudio rápido com o desfecho ou escreva uma nota.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3">
          <VoiceRecorder
            onRecordingComplete={handleRecording}
            isLoading={audio.isProcessing}
          />
          {audio.isProcessing && (
            <p className="text-sm text-muted-foreground">Transcrevendo...</p>
          )}
          {audio.error && (
            <p className="text-sm text-destructive">{audio.error}</p>
          )}
          {audioUrl && (
            <audio controls src={audioUrl} className="w-full rounded border" />
          )}
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Nota de conclusão</label>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder="O que foi feito? Como ficou?"
          />
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={completeTask.isPending}
          >
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={completeTask.isPending}>
            {completeTask.isPending ? "Concluindo..." : "Concluir tarefa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
