import React, { useState } from "react";
import {
  useListContacts,
  useCreateContact,
  useDeleteContact,
  getListContactsQueryKey,
  getGetOverviewSummaryQueryKey,
  type Contact,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EditContactDialog } from "@/components/EditContactDialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Plus, Mail, MessageCircle, Pencil, Trash2 } from "lucide-react";

const formSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  email: z.string().email("E-mail inválido").or(z.literal("")).optional(),
  whatsapp: z.string().optional(),
  avatarUrl: z.string().url("URL inválida").or(z.literal("")).optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function Contatos() {
  const { data: contacts, isLoading } = useListContacts();
  const createContact = useCreateContact();
  const deleteContact = useDeleteContact();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
    queryClient.invalidateQueries({
      queryKey: getGetOverviewSummaryQueryKey(),
    });
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Excluir "${name}"? Essa ação não pode ser desfeita.`)) return;
    try {
      await deleteContact.mutateAsync({ id });
      invalidate();
      toast({ title: "Pessoa excluída" });
    } catch {
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      whatsapp: "",
      avatarUrl: "",
      notes: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await createContact.mutateAsync({
        data: {
          name: values.name,
          email: values.email || undefined,
          whatsapp: values.whatsapp || undefined,
          avatarUrl: values.avatarUrl || undefined,
          notes: values.notes || undefined,
        },
      });
      queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
      queryClient.invalidateQueries({
        queryKey: getGetOverviewSummaryQueryKey(),
      });
      toast({ title: "Pessoa criada" });
      setOpen(false);
      form.reset();
    } catch {
      toast({ title: "Erro ao criar", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-serif font-bold text-primary">Pessoas</h1>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Nova Pessoa
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nova Pessoa</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="whatsapp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>WhatsApp</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="+55 11 9 9999-9999"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="avatarUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Foto (URL, opcional)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="https://..."
                        />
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
                      <FormLabel>Observações</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={3}
                          placeholder="Anotações sobre esta pessoa"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={createContact.isPending}
                  className="w-full"
                >
                  Salvar
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-32 animate-pulse bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {contacts?.map((contact) => (
            <Card
              key={contact.id}
              className="group hover:border-primary transition-colors h-full"
            >
              <CardContent className="p-5 flex items-start gap-4 h-full">
                <Link
                  href={`/contatos/${contact.id}`}
                  className="flex items-start gap-4 flex-1 min-w-0 cursor-pointer"
                >
                  {contact.avatarUrl ? (
                    <img
                      src={contact.avatarUrl}
                      alt={contact.name}
                      className="w-12 h-12 rounded-full object-cover bg-muted shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-serif font-bold shrink-0">
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <CardTitle className="mb-2 truncate">
                      {contact.name}
                    </CardTitle>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      {contact.email && (
                        <div className="flex items-center gap-2 truncate">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{contact.email}</span>
                        </div>
                      )}
                      {contact.whatsapp && (
                        <div className="flex items-center gap-2">
                          <MessageCircle className="w-3 h-3 text-green-600 shrink-0" />
                          <span>{contact.whatsapp}</span>
                        </div>
                      )}
                      {contact.notes && (
                        <p className="text-xs text-muted-foreground/80 line-clamp-2 pt-1">
                          {contact.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
                <div className="flex flex-col gap-1 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditing(contact)}
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(contact.id, contact.name)}
                    disabled={deleteContact.isPending}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <EditContactDialog
          open={!!editing}
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          contact={editing}
        />
      )}
    </div>
  );
}
