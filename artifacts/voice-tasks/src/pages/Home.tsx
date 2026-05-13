import React from "react";
import {
  useGetOverviewSummary,
  useGetRecentActivity,
  useGetUpcomingTasks,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import { useAudioCapture } from "@/hooks/use-audio-upload";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { CheckCircle2, MessageSquare, Plus, Clock } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export function Home() {
  const { data: summary } = useGetOverviewSummary();
  const { data: recentActivity, isLoading: loadingActivity } =
    useGetRecentActivity();
  const { data: upcomingTasks, isLoading: loadingUpcoming } =
    useGetUpcomingTasks();
  const audio = useAudioCapture();
  const { toast } = useToast();

  const [transcribedText, setTranscribedText] = React.useState("");
  const [audioObjectPath, setAudioObjectPath] = React.useState<string | null>(
    null,
  );
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = React.useState(false);

  const handleRecordingComplete = async (blob: Blob, mimeType: string) => {
    const result = await audio.process(blob, mimeType, { persist: true });
    if (result) {
      setTranscribedText(
        result.text || "Não foi possível transcrever. Digite sua tarefa.",
      );
      setAudioObjectPath(result.audioObjectPath);
      setAudioUrl(result.audioUrl);
      setShowCreateDialog(true);
    } else {
      toast({
        title: "Falha ao processar o áudio",
        description: audio.error ?? undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-500 pb-12">
      <section className="text-center py-12 space-y-6">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground">
          O que está na sua mente?
        </h1>
        <p className="text-muted-foreground text-lg max-w-md mx-auto">
          Grave um áudio para criar uma tarefa.
        </p>
        <VoiceRecorder
          onRecordingComplete={handleRecordingComplete}
          isLoading={audio.isProcessing}
        />
        {audio.isProcessing && (
          <p className="text-sm text-muted-foreground">Transcrevendo...</p>
        )}
      </section>

      {summary && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">
                {summary.openTasks}
              </div>
              <p className="text-sm text-muted-foreground font-medium">
                Tarefas Abertas
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">
                {summary.completedToday}
              </div>
              <p className="text-sm text-muted-foreground font-medium">
                Concluídas Hoje
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">
                {summary.totalSubjects}
              </div>
              <p className="text-sm text-muted-foreground font-medium">
                Assuntos
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">
                {summary.totalContacts}
              </div>
              <p className="text-sm text-muted-foreground font-medium">
                Pessoas
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      <div className="grid md:grid-cols-2 gap-8">
        <section className="space-y-4">
          <h2 className="text-2xl font-serif font-bold text-primary flex items-center gap-2">
            <Clock className="w-6 h-6" /> Próximas Tarefas
          </h2>
          {loadingUpcoming ? (
            <p className="text-muted-foreground text-sm">Carregando...</p>
          ) : upcomingTasks?.length === 0 ? (
            <p className="text-muted-foreground text-sm italic">
              Nenhuma tarefa próxima.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingTasks?.slice(0, 5).map((task) => (
                <Link key={task.id} href={`/tarefas/${task.id}`}>
                  <Card className="hover:border-primary cursor-pointer transition-colors shadow-sm">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium flex items-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: task.subject.color }}
                            />
                            {task.subject.name}
                          </span>
                          {task.dueAt && (
                            <span className="text-xs text-muted-foreground">
                              Para{" "}
                              {format(new Date(task.dueAt), "dd 'de' MMM", {
                                locale: ptBR,
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-serif font-bold text-primary flex items-center gap-2">
            <MessageSquare className="w-6 h-6" /> Atividade Recente
          </h2>
          {loadingActivity ? (
            <p className="text-muted-foreground text-sm">Carregando...</p>
          ) : recentActivity?.length === 0 ? (
            <p className="text-muted-foreground text-sm italic">
              Nenhuma atividade recente.
            </p>
          ) : (
            <div className="space-y-3">
              {recentActivity?.slice(0, 6).map((entry) => (
                <Card
                  key={entry.id}
                  className="border border-border bg-card shadow-sm"
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="flex items-center justify-center w-9 h-9 rounded-full bg-secondary text-primary shrink-0">
                      {entry.type === "task_completed" ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : entry.type === "message_sent" ? (
                        <MessageSquare className="w-5 h-5" />
                      ) : (
                        <Plus className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {entry.summary}
                      </p>
                      <time className="text-xs text-muted-foreground">
                        {format(new Date(entry.occurredAt), "dd/MM HH:mm")}
                      </time>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      <CreateTaskDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        initialText={transcribedText}
        audioObjectPath={audioObjectPath}
        audioUrl={audioUrl}
      />
    </div>
  );
}
