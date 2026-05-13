import React from "react";
import { useParams, Link } from "wouter";
import { useGetContact, getGetContactQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Mail, MessageCircle, CheckCircle2, Circle } from "lucide-react";

export function ContatoDetail() {
  const params = useParams();
  const id = Number(params.id);
  const { data: contact, isLoading } = useGetContact(id, { query: { enabled: !!id, queryKey: getGetContactQueryKey(id) } });

  if (isLoading) return <p className="animate-pulse">Carregando...</p>;
  if (!contact) return <p>Contato não encontrado.</p>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Link href="/contatos" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Voltar para pessoas
      </Link>
      
      <div className="flex items-center gap-6 pb-6 border-b">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-serif font-bold">
          {contact.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">{contact.name}</h1>
          <div className="flex gap-4 mt-2 text-muted-foreground">
            {contact.email && <span className="flex items-center gap-1.5"><Mail className="w-4 h-4"/> {contact.email}</span>}
            {contact.whatsapp && <span className="flex items-center gap-1.5"><MessageCircle className="w-4 h-4"/> {contact.whatsapp}</span>}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-serif font-semibold">Tarefas Relacionadas</h2>
          {contact.tasks?.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhuma tarefa associada a esta pessoa.</p>
          ) : (
            <div className="space-y-3">
              {contact.tasks?.map(task => (
                <Link key={task.id} href={`/tarefas/${task.id}`}>
                  <Card className="hover:border-primary cursor-pointer transition-colors shadow-sm">
                    <CardContent className="p-4 flex items-start gap-3">
                      {task.status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" /> : <Circle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />}
                      <div>
                        <p className={`font-medium ${task.status === 'completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{task.title}</p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
