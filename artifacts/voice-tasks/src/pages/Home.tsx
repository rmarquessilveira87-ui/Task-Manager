import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetOverviewSummary, useGetRecentActivity, useGetUpcomingTasks, useTranscribeAudio } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import { Link } from "wouter";
import { CheckCircle2, MessageSquare, Plus, Clock } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export function Home() {
  const { data: summary, isLoading: loadingSummary } = useGetOverviewSummary();
  const { data: recentActivity, isLoading: loadingActivity } = useGetRecentActivity();
  const { data: upcomingTasks, isLoading: loadingUpcoming } = useGetUpcomingTasks();
  const [transcribing, setTranscribing] = React.useState(false);
  const [transcribedText, setTranscribedText] = React.useState("");
  const [showCreateDialog, setShowCreateDialog] = React.useState(false);
  
  const transcribeMutation = useTranscribeAudio();

  const handleRecordingComplete = async (blob: Blob, mimeType: string) => {
    setTranscribing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64data = (reader.result as string).split(',')[1];
        try {
          const res = await transcribeMutation.mutateAsync({
            data: { audioBase64: base64data, mimeType }
          });
          setTranscribedText(res.text);
          setShowCreateDialog(true);
        } catch (err) {
          console.error("Transcription failed", err);
          setTranscribedText("Não foi possível transcrever. Digite sua tarefa.");
          setShowCreateDialog(true);
        } finally {
          setTranscribing(false);
        }
      };
    } catch (err) {
      console.error(err);
      setTranscribing(false);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-500 pb-12">
      <section className="text-center py-12 space-y-6">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground">O que está na sua mente?</h1>
        <p className="text-muted-foreground text-lg max-w-md mx-auto">Grave um áudio para criar uma tarefa.</p>
        
        <VoiceRecorder onRecordingComplete={handleRecordingComplete} isLoading={transcribing} />
      </section>

      {summary && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">{summary.openTasks}</div>
              <p className="text-sm text-muted-foreground font-medium">Tarefas Abertas</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">{summary.completedToday}</div>
              <p className="text-sm text-muted-foreground font-medium">Concluídas Hoje</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">{summary.totalSubjects}</div>
              <p className="text-sm text-muted-foreground font-medium">Assuntos</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border shadow-sm">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary">{summary.totalContacts}</div>
              <p className="text-sm text-muted-foreground font-medium">Pessoas</p>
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
            <p className="text-muted-foreground text-sm italic">Nenhuma tarefa próxima.</p>
          ) : (
            <div className="space-y-3">
              {upcomingTasks?.slice(0, 5).map(task => (
                <Link key={task.id} href={`/tarefas/${task.id}`}>
                  <Card className="hover:border-primary cursor-pointer transition-colors shadow-sm">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: task.subject.color }} />
                            {task.subject.name}
                          </span>
                          {task.dueAt && (
                            <span className="text-xs text-muted-foreground">
                              Para {format(new Date(task.dueAt), "dd 'de' MMM", { locale: ptBR })}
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
            <p className="text-muted-foreground text-sm italic">Nenhuma atividade recente.</p>
          ) : (
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
              {recentActivity?.slice(0, 5).map((entry, index) => (
                <div key={entry.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-secondary text-primary shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
                    {entry.type === 'task_completed' ? <CheckCircle2 className="w-5 h-5" /> : 
                     entry.type === 'message_sent' ? <MessageSquare className="w-5 h-5" /> : 
                     <Plus className="w-5 h-5" />}
                  </div>
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-border bg-card shadow-sm">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{entry.summary}</span>
                    </div>
                    <time className="text-xs text-muted-foreground block">{format(new Date(entry.occurredAt), "dd/MM/yyyy HH:mm")}</time>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <CreateTaskDialog 
        open={showCreateDialog} 
        onOpenChange={setShowCreateDialog} 
        initialText={transcribedText} 
      />
    </div>
  );
}
