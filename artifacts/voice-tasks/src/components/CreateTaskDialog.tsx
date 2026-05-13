import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateTask,
  useListSubjects,
  useListContacts,
  useSuggestTaskFields,
  getListTasksQueryKey,
  getGetOverviewSummaryQueryKey,
  getGetRecentActivityQueryKey,
  getGetUpcomingTasksQueryKey,
} from "@workspace/api-client-react";
import { Sparkles } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

const priorities = ["low", "normal", "high"] as const;

const formSchema = z.object({
  title: z.string().min(1, "O título é obrigatório"),
  notes: z.string().optional(),
  subjectId: z.coerce.number().min(1, "O assunto é obrigatório"),
  priority: z.enum(priorities),
  dueAt: z.string().optional(),
  contactIds: z.array(z.number()).optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialText: string;
  audioObjectPath?: string | null;
  audioUrl?: string | null;
}

export function CreateTaskDialog({
  open,
  onOpenChange,
  initialText,
  audioObjectPath,
  audioUrl,
}: CreateTaskDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createTask = useCreateTask();
  const suggestTask = useSuggestTaskFields();
  const { data: subjects } = useListSubjects();
  const { data: contacts } = useListContacts();
  const [suggestedSubjectName, setSuggestedSubjectName] = React.useState<
    string | null
  >(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      notes: "",
      subjectId: 0,
      priority: "normal",
      dueAt: "",
      contactIds: [],
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: initialText ?? "",
      notes: "",
      subjectId: 0,
      priority: "normal",
      dueAt: "",
      contactIds: [],
    });
    setSuggestedSubjectName(null);
    const text = (initialText ?? "").trim();
    if (!text) return;
    let cancelled = false;
    suggestTask
      .mutateAsync({ data: { text } })
      .then((s) => {
        if (cancelled) return;
        form.reset({
          title: s.title || text.slice(0, 80),
          notes: s.notes ?? "",
          subjectId: s.subjectId ?? 0,
          priority: s.priority ?? "normal",
          dueAt: s.dueAt
            ? new Date(s.dueAt).toISOString().slice(0, 10)
            : "",
          contactIds: s.contactIds ?? [],
        });
        setSuggestedSubjectName(s.suggestedSubjectName ?? null);
      })
      .catch(() => {
        // keep raw text in title; user can edit manually
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialText]);

  const onSubmit = async (values: FormValues) => {
    try {
      await createTask.mutateAsync({
        data: {
          title: values.title,
          notes: values.notes || undefined,
          subjectId: values.subjectId,
          priority: values.priority,
          dueAt: values.dueAt
            ? new Date(values.dueAt).toISOString()
            : undefined,
          contactIds: values.contactIds?.length ? values.contactIds : undefined,
          audioObjectPath: audioObjectPath ?? undefined,
        },
      });

      toast({ title: "Tarefa criada" });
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
      form.reset();
    } catch {
      toast({ title: "Erro ao criar tarefa", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova tarefa</DialogTitle>
          {(audioUrl || suggestTask.isPending) && (
            <DialogDescription>
              {suggestTask.isPending
                ? "Interpretando o texto e sugerindo campos..."
                : "Áudio gravado anexado. Você pode revisar a transcrição abaixo."}
            </DialogDescription>
          )}
        </DialogHeader>
        {audioUrl && (
          <audio
            controls
            src={audioUrl}
            className="w-full rounded border bg-muted/40"
          />
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Anotações</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subjectId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assunto</FormLabel>
                  <Select
                    onValueChange={(v) => field.onChange(Number(v))}
                    value={field.value ? String(field.value) : ""}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um assunto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {subjects?.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {suggestedSubjectName && !field.value ? (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Sugestão de novo assunto: "{suggestedSubjectName}"
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prioridade</FormLabel>
                    <Select
                      onValueChange={(v) =>
                        field.onChange(v as (typeof priorities)[number])
                      }
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Prioridade" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Baixa</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">Alta</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dueAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vencimento</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {contacts && contacts.length > 0 && (
              <div className="space-y-2">
                <Label>Pessoas envolvidas</Label>
                <Controller
                  control={form.control}
                  name="contactIds"
                  render={({ field }) => {
                    const selected = new Set(field.value ?? []);
                    return (
                      <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto rounded border p-2">
                        {contacts.map((c) => {
                          const checked = selected.has(c.id);
                          return (
                            <label
                              key={c.id}
                              className="flex items-center gap-2 text-sm cursor-pointer"
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) => {
                                  const next = new Set(selected);
                                  if (v) next.add(c.id);
                                  else next.delete(c.id);
                                  field.onChange(Array.from(next));
                                }}
                              />
                              <span>{c.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    );
                  }}
                />
              </div>
            )}
            <div className="flex justify-end pt-2 gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={createTask.isPending}>
                {createTask.isPending ? "Criando..." : "Criar tarefa"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
