import React, { useState } from "react";
import {
  useListTasks,
  useListSubjects,
  useListContacts,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type StatusFilter = "all" | "open" | "completed";

export function Tarefas() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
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
      query: {
        queryKey: ["tasks", status, subjectId, contactId, search],
      },
    },
  );

  const { data: subjects } = useListSubjects();
  const { data: contacts } = useListContacts();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <h1 className="text-3xl font-serif font-bold text-primary">
          Minhas Tarefas
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-row gap-3 w-full md:w-auto">
          <Input
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-56"
          />
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as StatusFilter)}
          >
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="open">Abertas</SelectItem>
              <SelectItem value="completed">Concluídas</SelectItem>
            </SelectContent>
          </Select>
          <Select value={subjectId} onValueChange={setSubjectId}>
            <SelectTrigger className="w-full sm:w-44">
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
            <SelectTrigger className="w-full sm:w-44">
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
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="h-24 animate-pulse bg-muted" />
          ))}
        </div>
      ) : tasks?.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg">
            Nenhuma tarefa encontrada.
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
                  <div className="flex items-center gap-2">
                    {task.priority === "high" && (
                      <span className="text-xs font-bold text-destructive bg-destructive/10 px-2 py-1 rounded">
                        ALTA
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
