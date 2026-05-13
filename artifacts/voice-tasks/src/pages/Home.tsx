import React, { useState } from "react";
import {
  useGetOverviewSummary,
  useListTasks,
  useListSubjects,
  useListContacts,
} from "@workspace/api-client-react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import { useAudioCapture } from "@/hooks/use-audio-upload";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type StatusFilter = "all" | "open" | "completed";

export function Home() {
  const { data: summary } = useGetOverviewSummary();
  const audio = useAudioCapture();
  const { toast } = useToast();

  const [transcribedText, setTranscribedText] = useState("");
  const [audioObjectPath, setAudioObjectPath] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("open");
  const [subjectId, setSubjectId] = useState<string>("all");
  const [contactId, setContactId] = useState<string>("all");

  const { data: tasks, isLoading } = useListTasks(
    {
      status,
      subjectId: subjectId === "all" ? undefined : Number(subjectId),
      contactId: contactId === "all" ? undefined : Number(contactId),
      search: search || undefined,
    },
    {
      query: { queryKey: ["tasks", status, subjectId, contactId, search] },
    },
  );
  const { data: subjects } = useListSubjects();
  const { data: contacts } = useListContacts();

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
    <div className="space-y-10 animate-in fade-in duration-500 pb-12">
      <section className="text-center py-10 space-y-5">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground">
          O que está na sua mente?
        </h1>
        <p className="text-muted-foreground text-lg max-w-md mx-auto">
          Grave um áudio para criar uma nova tarefa.
        </p>
        <VoiceRecorder
          onRecordingComplete={handleRecordingComplete}
          isLoading={audio.isProcessing}
        />
        {audio.isProcessing && (
          <p className="text-sm text-muted-foreground">Transcrevendo...</p>
        )}
        <div className="pt-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              setTranscribedText("");
              setAudioObjectPath(null);
              setAudioUrl(null);
              setShowCreateDialog(true);
            }}
          >
            <Pencil className="w-4 h-4" /> Criar por escrito
          </Button>
        </div>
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

      <section className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <h2 className="text-2xl font-serif font-bold text-primary">
            Minhas Tarefas
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-row gap-3 w-full md:w-auto">
            <Input
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-48"
            />
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as StatusFilter)}
            >
              <SelectTrigger className="w-full sm:w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="open">Abertas</SelectItem>
                <SelectItem value="completed">Concluídas</SelectItem>
              </SelectContent>
            </Select>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Assunto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os assuntos</SelectItem>
                {subjects?.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={contactId} onValueChange={setContactId}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Pessoa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as pessoas</SelectItem>
                {contacts?.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-24 animate-pulse bg-muted" />
            ))}
          </div>
        ) : tasks?.length === 0 ? (
          <div className="text-center py-12 border border-dashed rounded">
            <p className="text-muted-foreground">
              Nenhuma tarefa encontrada com estes filtros.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {tasks?.map((task) => (
              <Link key={task.id} href={`/tarefas/${task.id}`}>
                <Card className="hover:border-primary cursor-pointer transition-all hover:shadow-md">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div className="space-y-1">
                      <CardTitle
                        className={`text-xl ${
                          task.status === "completed"
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {task.title}
                      </CardTitle>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span
                          className="text-xs px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1.5"
                          style={{
                            backgroundColor: `${task.subject.color}20`,
                            color: task.subject.color,
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: task.subject.color }}
                          />
                          {task.subject.name}
                        </span>
                        {task.contacts?.slice(0, 2).map((c) => (
                          <span
                            key={c.id}
                            className="text-xs px-2 py-0.5 rounded bg-secondary text-secondary-foreground"
                          >
                            {c.name}
                          </span>
                        ))}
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
                    {task.priority === "high" && (
                      <span className="text-xs font-bold text-destructive bg-destructive/10 px-2 py-1 rounded">
                        ALTA
                      </span>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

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
