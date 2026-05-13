import React from "react";
import { useParams, Link, useLocation } from "wouter";
import { useGetTask, useCompleteTask, useReopenTask, useDeleteTask, getGetTaskQueryKey, getListTasksQueryKey, getGetOverviewSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, Check, RotateCcw, Trash2, Mail, MessageCircle } from "lucide-react";

export function TarefaDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const id = Number(params.id);
  const { data: task, isLoading } = useGetTask(id, { query: { enabled: !!id, queryKey: getGetTaskQueryKey(id) } });
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const completeTask = useCompleteTask();
  const reopenTask = useReopenTask();
  const deleteTask = useDeleteTask();

  if (isLoading) return <div className="animate-pulse space-y-4">
    <div className="h-8 w-1/3 bg-muted rounded"></div>
    <div className="h-32 bg-muted rounded"></div>
  </div>;
  
  if (!task) return <p>Tarefa não encontrada.</p>;

  const handleComplete = async () => {
    try {
      await completeTask.mutateAsync({ id, data: {} });
      queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetOverviewSummaryQueryKey() });
      toast({ title: "Tarefa concluída" });
    } catch {
      toast({ title: "Erro ao concluir", variant: "destructive" });
    }
  };

  const handleReopen = async () => {
    try {
      await reopenTask.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetOverviewSummaryQueryKey() });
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
      queryClient.invalidateQueries({ queryKey: getGetOverviewSummaryQueryKey() });
      toast({ title: "Tarefa excluída" });
      setLocation("/tarefas");
    } catch {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 max-w-3xl animate-in fade-in duration-500">
      <Link href="/tarefas" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors mb-4">
        <ArrowLeft className="w-4 h-4 mr-1" /> Voltar para tarefas
      </Link>
      
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <h1 className={`text-3xl font-serif font-bold ${task.status === 'completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
            {task.title}
          </h1>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1.5" style={{ backgroundColor: `${task.subject.color}20`, color: task.subject.color }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: task.subject.color }} />
              {task.subject.name}
            </span>
            {task.priority && (
              <span className="text-xs px-2 py-1 rounded bg-secondary text-secondary-foreground font-medium uppercase tracking-wider">
                {task.priority}
              </span>
            )}
            {task.dueAt && (
              <span className="text-sm text-muted-foreground">
                Vence {format(new Date(task.dueAt), "dd 'de' MMMM", { locale: ptBR })}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex gap-2">
          {task.status === 'open' ? (
            <Button onClick={handleComplete} disabled={completeTask.isPending} className="gap-2">
              <Check className="w-4 h-4" /> Concluir
            </Button>
          ) : (
            <Button variant="outline" onClick={handleReopen} disabled={reopenTask.isPending} className="gap-2">
              <RotateCcw className="w-4 h-4" /> Reabrir
            </Button>
          )}
          <Button variant="destructive" size="icon" onClick={handleDelete} disabled={deleteTask.isPending}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {task.notes && (
        <Card className="bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="whitespace-pre-wrap text-foreground/90">{task.notes}</p>
          </CardContent>
        </Card>
      )}
      
      {task.contacts && task.contacts.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-serif font-semibold text-lg">Pessoas envolvidas</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {task.contacts.map(contact => (
              <Card key={contact.id} className="bg-background shadow-sm">
                <CardContent className="p-4 flex justify-between items-center">
                  <span className="font-medium">{contact.name}</span>
                  <div className="flex gap-2">
                    {contact.email && (
                      <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full">
                        <Mail className="w-4 h-4" />
                      </Button>
                    )}
                    {contact.whatsapp && (
                      <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full text-green-600">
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
    </div>
  );
}
