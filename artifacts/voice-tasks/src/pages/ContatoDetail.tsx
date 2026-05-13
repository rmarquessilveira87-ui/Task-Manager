import React, { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  useGetContact,
  useDeleteContact,
  getGetContactQueryKey,
  getListContactsQueryKey,
  getGetOverviewSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Mail,
  MessageCircle,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  SendMessageDialog,
  type SendChannel,
  type SendDialogContact,
} from "@/components/SendMessageDialog";
import { EditContactDialog } from "@/components/EditContactDialog";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export function ContatoDetail() {
  const params = useParams();
  const id = Number(params.id);
  const { data: contact, isLoading } = useGetContact(id, {
    query: { enabled: !!id, queryKey: getGetContactQueryKey(id) },
  });

  const [sendChannel, setSendChannel] = useState<SendChannel | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const deleteContact = useDeleteContact();

  if (isLoading) return <p className="animate-pulse">Carregando...</p>;
  if (!contact) return <p>Contato não encontrado.</p>;

  const handleDelete = async () => {
    if (
      !confirm(
        `Excluir "${contact.name}"? Essa ação não pode ser desfeita.`,
      )
    )
      return;
    try {
      await deleteContact.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
      queryClient.invalidateQueries({
        queryKey: getGetOverviewSummaryQueryKey(),
      });
      toast({ title: "Pessoa excluída" });
      setLocation("/contatos");
    } catch {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  };

  const sendContact: SendDialogContact = {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    whatsapp: contact.whatsapp,
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Link
        href="/contatos"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Voltar para pessoas
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b">
        <div className="flex items-center gap-6">
          {contact.avatarUrl ? (
            <img
              src={contact.avatarUrl}
              alt={contact.name}
              className="w-20 h-20 rounded-full object-cover bg-muted"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-serif font-bold">
              {contact.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">
              {contact.name}
            </h1>
            <div className="flex flex-wrap gap-4 mt-2 text-muted-foreground text-sm">
              {contact.email && (
                <span className="flex items-center gap-1.5">
                  <Mail className="w-4 h-4" /> {contact.email}
                </span>
              )}
              {contact.whatsapp && (
                <span className="flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4" /> {contact.whatsapp}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {contact.email && (
            <Button
              variant="secondary"
              className="gap-2"
              onClick={() => setSendChannel("email")}
            >
              <Mail className="w-4 h-4" /> Enviar email
            </Button>
          )}
          {contact.whatsapp && (
            <Button
              variant="secondary"
              className="gap-2 text-green-700"
              onClick={() => setSendChannel("whatsapp")}
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </Button>
          )}
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setShowEdit(true)}
          >
            <Pencil className="w-4 h-4" /> Editar
          </Button>
          <Button
            variant="destructive"
            size="icon"
            onClick={handleDelete}
            disabled={deleteContact.isPending}
            aria-label="Excluir"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {contact.notes && (
        <Card className="bg-card/50 shadow-none">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Observações
            </p>
            <p className="whitespace-pre-wrap text-foreground/90">
              {contact.notes}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-serif font-semibold">
            Tarefas Relacionadas
          </h2>
          {contact.tasks?.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhuma tarefa associada a esta pessoa.
            </p>
          ) : (
            <div className="space-y-3">
              {contact.tasks?.map((task) => (
                <Link key={task.id} href={`/tarefas/${task.id}`}>
                  <Card className="hover:border-primary cursor-pointer transition-colors shadow-sm">
                    <CardContent className="p-4 flex items-start gap-3">
                      {task.status === "completed" ? (
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`font-medium ${
                            task.status === "completed"
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {task.title}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-serif font-semibold">
            Mensagens recentes
          </h2>
          {contact.recentMessages?.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhuma mensagem enviada ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {contact.recentMessages?.map((m) => (
                <Card key={m.id} className="shadow-sm">
                  <CardContent className="p-3 text-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {m.channel === "email" ? "Email" : "WhatsApp"}
                      </span>
                      <span
                        className={`text-xs uppercase ${
                          m.status === "sent"
                            ? "text-green-700"
                            : "text-destructive"
                        }`}
                      >
                        {m.status === "sent" ? "Enviado" : "Falhou"}
                      </span>
                    </div>
                    {m.subject && (
                      <p className="text-xs text-muted-foreground">
                        {m.subject}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap text-foreground/80">
                      {m.body}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(m.createdAt), "dd/MM/yyyy HH:mm")}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <SendMessageDialog
        open={sendChannel !== null}
        onOpenChange={(open) => {
          if (!open) setSendChannel(null);
        }}
        channel={sendChannel}
        contact={sendContact}
        defaultSubject={`Olá, ${contact.name}`}
        defaultBody={`Olá ${contact.name},\n\n`}
      />

      <EditContactDialog
        open={showEdit}
        onOpenChange={setShowEdit}
        contact={contact}
      />
    </div>
  );
}
