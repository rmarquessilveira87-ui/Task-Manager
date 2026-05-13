import React, { useState } from "react";
import {
  useListSubjects,
  useCreateSubject,
  useDeleteSubject,
  useUpdateSubject,
  getListSubjectsQueryKey,
  getGetOverviewSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Pencil } from "lucide-react";

export function Assuntos() {
  const { data: subjects, isLoading } = useListSubjects();
  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const deleteSubject = useDeleteSubject();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#8b5a2b");

  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#8b5a2b");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListSubjectsQueryKey() });
    queryClient.invalidateQueries({
      queryKey: getGetOverviewSummaryQueryKey(),
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await createSubject.mutateAsync({
        data: { name: newName, color: newColor },
      });
      setNewName("");
      invalidate();
      toast({ title: "Assunto criado" });
    } catch {
      toast({ title: "Erro ao criar", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Excluir este assunto?")) return;
    try {
      await deleteSubject.mutateAsync({ id });
      invalidate();
      toast({ title: "Assunto excluído" });
    } catch {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  };

  const openEdit = (
    subject: { id: number; name: string; color: string } | null,
  ) => {
    if (!subject) return;
    setEditId(subject.id);
    setEditName(subject.name);
    setEditColor(subject.color);
  };

  const handleSaveEdit = async () => {
    if (editId == null || !editName.trim()) return;
    try {
      await updateSubject.mutateAsync({
        id: editId,
        data: { name: editName.trim(), color: editColor },
      });
      invalidate();
      toast({ title: "Assunto atualizado" });
      setEditId(null);
    } catch {
      toast({ title: "Erro ao atualizar", variant: "destructive" });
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
            <Input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              className="w-12 h-10 p-1 cursor-pointer"
            />
            <Input
              placeholder="Novo assunto..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={createSubject.isPending || !newName.trim()}
              className="gap-2"
            >
              <Plus className="w-4 h-4" /> Criar
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-32 animate-pulse bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjects?.map((subject) => (
            <Card
              key={subject.id}
              className="group hover:border-primary transition-colors"
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-5 h-5 rounded-full shadow-inner"
                      style={{ backgroundColor: subject.color }}
                    />
                    <h3 className="font-serif font-bold text-lg">
                      {subject.name}
                    </h3>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(subject)}
                      className="text-muted-foreground hover:text-primary"
                      aria-label="Renomear"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(subject.id)}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {subject.openTaskCount}
                  </span>{" "}
                  tarefas abertas
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={editId !== null}
        onOpenChange={(open) => {
          if (!open) setEditId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear assunto</DialogTitle>
          </DialogHeader>
          <div className="flex items-center gap-3">
            <Input
              type="color"
              value={editColor}
              onChange={(e) => setEditColor(e.target.value)}
              className="w-12 h-10 p-1 cursor-pointer"
            />
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Nome do assunto"
              className="flex-1"
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setEditId(null)}
              disabled={updateSubject.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={updateSubject.isPending || !editName.trim()}
            >
              {updateSubject.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
