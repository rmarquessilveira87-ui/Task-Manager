import React, { useState } from "react";
import { useListSubjects, useCreateSubject, useDeleteSubject, getListSubjectsQueryKey, getGetOverviewSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus } from "lucide-react";

export function Assuntos() {
  const { data: subjects, isLoading } = useListSubjects();
  const createSubject = useCreateSubject();
  const deleteSubject = useDeleteSubject();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#8b5a2b");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    
    try {
      await createSubject.mutateAsync({
        data: { name: newName, color: newColor }
      });
      setNewName("");
      queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetOverviewSummaryQueryKey() });
      toast({ title: "Assunto criado" });
    } catch {
      toast({ title: "Erro ao criar", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Excluir este assunto?")) return;
    try {
      await deleteSubject.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetOverviewSummaryQueryKey() });
      toast({ title: "Assunto excluído" });
    } catch {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-3xl font-serif font-bold text-primary">Assuntos</h1>
      </div>

      <Card className="bg-card shadow-sm border-dashed">
        <CardContent className="p-4">
          <form onSubmit={handleCreate} className="flex items-center gap-3">
            <Input type="color" value={newColor} onChange={e => setNewColor(e.target.value)} className="w-12 h-10 p-1 cursor-pointer" />
            <Input 
              placeholder="Novo assunto..." 
              value={newName} 
              onChange={e => setNewName(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={createSubject.isPending || !newName.trim()} className="gap-2">
              <Plus className="w-4 h-4" /> Criar
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1,2,3].map(i => <Card key={i} className="h-32 animate-pulse bg-muted" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjects?.map(subject => (
            <Card key={subject.id} className="group hover:border-primary transition-colors">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full shadow-inner" style={{ backgroundColor: subject.color }} />
                    <h3 className="font-serif font-bold text-lg">{subject.name}</h3>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(subject.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{subject.openTaskCount}</span> tarefas abertas
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
