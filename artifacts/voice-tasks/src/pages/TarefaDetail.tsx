import React, { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  useGetTask,
  useReopenTask,
  useDeleteTask,
  getGetTaskQueryKey,
  getListTasksQueryKey,
  getGetOverviewSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  Check,
  RotateCcw,
  Trash2,
  Mail,
  MessageCircle,
  Pencil,
} from "lucide-react";
import { CompleteTaskDialog } from "@/components/CompleteTaskDialog";
import { EditTaskDialog } from "@/components/EditTaskDialog";
import {
  SendMessageDialog,
  type SendChannel,
  type SendDialogContact,
} from "@/components/SendMessageDialog";

export function TarefaDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const id = Number(params.id);
  const { data: task, isLoading } = useGetTask(id, {
    query: { enabled: !!id, queryKey: getGetTaskQueryKey(id) },
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const reopenTask = useReopenTask();
  const deleteTask = useDeleteTask();

  const [showComplete, setShowComplete] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [sendChannel, setSendChannel] = useState<SendChannel | null>(null);
  const [sendContact, setSendContact] = useState<SendDialogContact | null>(
    null,
  );

  if (isLoading)
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-1/3 bg-muted rounded"></div>
        <div className="h-32 bg-muted rounded"></div>
      </div>
    );

  if (!task) return <p>Tarefa não encontrada.</p>;

  const handleReopen = async () => {
    try {
      await reopenTask.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      queryClient.invalidateQueries({
        queryKey: getGetOverviewSummaryQueryKey(),
      });
      toast({ title: "Tarefa reaberta" });
    } catch {
      toast({ title: "Erro ao reabrir", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!confirm("Tem certeza que deseja excluir?")) return;
    try {
      await deleteTask.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      queryClient.invalidateQueries({
        queryKey: getGetOverviewSummaryQueryKey(),
      });
      toast({ title: "Tarefa excluída" });
      setLocation("/tarefas");
    } catch {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  };

  const openSendDialog = (
    channel: SendChannel,
    contact: SendDialogContact,
  ) => {
    setSendChannel(channel);
    setSendContact(contact);
  };

  const defaultEmailBody = `Olá,\n\nEntro em contato sobre a tarefa: "${task.title}".`;
  const defaultEmailSubject = `Tarefa: ${task.title}`;
  const defaultWhatsappBody = `Olá! Sobre a tarefa "${task.title}".`;

  return (
    <div className="space-y-6 max-w-3xl animate-in fade-in duration-500">
      <Link
        href="/tarefas"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Voltar para tarefas
      </Link>

      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <h1
            className={`text-3xl font-serif font-bold ${
              task.status === "completed"
                ? "line-through text-muted-foreground"
                : "text-foreground"
            }`}
          >
            {task.title}
          </h1>
          <div className="flex flex-wrap gap-2 items-center">
            <span
              className="text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1.5"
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
            {task.priority && (
              <span className="text-xs px-2 py-1 rounded bg-secondary text-secondary-foreground font-medium uppercase tracking-wider">
                {task.priority}
              </span>
            )}
            {task.dueAt && (
              <span className="text-sm text-muted-foreground">
                Vence{" "}
                {format(new Date(task.dueAt), "dd 'de' MMMM", { locale: ptBR })}
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowEdit(true)}
            className="gap-2"
          >
            <Pencil className="w-4 h-4" /> Editar
          </Button>
          {task.status === "open" ? (
            <Button onClick={() => setShowComplete(true)} className="gap-2">
              <Check className="w-4 h-4" /> Concluir por áudio
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={handleReopen}
              disabled={reopenTask.isPending}
              className="gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Reabrir tarefa
            </Button>
          )}
          <Button
            variant="destructive"
            size="icon"
            onClick={handleDelete}
            disabled={deleteTask.isPending}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {task.audioUrl && (
        <Card className="bg-card/50 shadow-none">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              Áudio original
            </p>
            <audio controls src={task.audioUrl} className="w-full" />
          </CardContent>
        </Card>
      )}

      {task.notes && (
        <Card className="bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="whitespace-pre-wrap text-foreground/90">
              {task.notes}
            </p>
          </CardContent>
        </Card>
      )}

      {(task.completionNote || task.completionAudioUrl) && (
          <Card className="bg-secondary/30 border-secondary">
            <CardContent className="p-4 space-y-2">
              <p className="text-sm font-medium text-primary">
                {task.status === "completed"
                  ? "Nota de conclusão"
                  : "Histórico de conclusão anterior"}
              </p>
              {task.completionNote && (
                <p className="whitespace-pre-wrap text-foreground/90">
                  {task.completionNote}
                </p>
              )}
              {task.completionAudioUrl && (
                <audio
                  controls
                  src={task.completionAudioUrl}
                  className="w-full"
                />
              )}
              {task.completedAt && (
                <p className="text-xs text-muted-foreground">
                  Concluída em{" "}
                  {format(new Date(task.completedAt), "dd/MM/yyyy HH:mm")}
                </p>
              )}
            </CardContent>
          </Card>
        )}

      {task.contacts && task.contacts.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-serif font-semibold text-lg">
            Pessoas envolvidas
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {task.contacts.map((contact) => (
              <Card key={contact.id} className="bg-background shadow-sm">
                <CardContent className="p-4 flex justify-between items-center">
                  <span className="font-medium">{contact.name}</span>
                  <div className="flex gap-2">
                    {contact.email && (
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8 rounded-full"
                        onClick={() =>
                          openSendDialog("email", {
                            id: contact.id,
                            name: contact.name,
                            email: contact.email,
                            whatsapp: contact.whatsapp,
                          })
                        }
                      >
                        <Mail className="w-4 h-4" />
                      </Button>
                    )}
                    {contact.whatsapp && (
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8 rounded-full text-green-600"
                        onClick={() =>
                          openSendDialog("whatsapp", {
                            id: contact.id,
                            name: contact.name,
                            email: contact.email,
                            whatsapp: contact.whatsapp,
                          })
                        }
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {task.messages && task.messages.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-serif font-semibold text-lg">
            Mensagens enviadas
          </h3>
          <div className="space-y-2">
            {task.messages.map((m) => (
              <Card key={m.id} className="shadow-sm">
                <CardContent className="p-3 text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {m.channel === "email" ? "Email" : "WhatsApp"} →{" "}
                      {m.contact?.name ?? m.recipient}
                    </span>
                    <span
                      className={`text-xs uppercase tracking-wider ${
                        m.status === "sent"
                          ? "text-green-700"
                          : "text-destructive"
                      }`}
                    >
                      {m.status === "sent" ? "Enviado" : "Falhou"}
                    </span>
                  </div>
                  {m.subject && (
                    <p className="text-xs text-muted-foreground">{m.subject}</p>
                  )}
                  <p className="text-foreground/80 whitespace-pre-wrap">
                    {m.body}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(m.createdAt), "dd/MM/yyyy HH:mm")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <CompleteTaskDialog
        open={showComplete}
        onOpenChange={setShowComplete}
        taskId={id}
      />
      <EditTaskDialog
        open={showEdit}
        onOpenChange={setShowEdit}
        task={task}
      />
      <SendMessageDialog
        open={sendChannel !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSendChannel(null);
            setSendContact(null);
          }
        }}
        channel={sendChannel}
        contact={sendContact}
        taskId={id}
        defaultSubject={defaultEmailSubject}
        defaultBody={
          sendChannel === "whatsapp" ? defaultWhatsappBody : defaultEmailBody
        }
      />
    </div>
  );
}
