import React, { useState } from "react";
import { useListContacts, useCreateContact, getListContactsQueryKey, getGetOverviewSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Plus, Mail, MessageCircle } from "lucide-react";

const formSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  email: z.string().email("E-mail inválido").or(z.literal("")).optional(),
  whatsapp: z.string().optional(),
  notes: z.string().optional(),
});

export function Contatos() {
  const { data: contacts, isLoading } = useListContacts();
  const createContact = useCreateContact();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", email: "", whatsapp: "", notes: "" },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      await createContact.mutateAsync({
        data: {
          name: values.name,
          email: values.email || undefined,
          whatsapp: values.whatsapp || undefined,
          notes: values.notes || undefined,
        }
      });
      queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetOverviewSummaryQueryKey() });
      toast({ title: "Contato criado" });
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
            <Button className="gap-2"><Plus className="w-4 h-4"/> Nova Pessoa</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Pessoa</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Nome</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage/></FormItem>
                )}/>
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem><FormLabel>E-mail</FormLabel><FormControl><Input type="email" {...field}/></FormControl><FormMessage/></FormItem>
                )}/>
                <FormField control={form.control} name="whatsapp" render={({ field }) => (
                  <FormItem><FormLabel>WhatsApp</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage/></FormItem>
                )}/>
                <Button type="submit" disabled={createContact.isPending} className="w-full">Salvar</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1,2,3].map(i => <Card key={i} className="h-32 animate-pulse bg-muted" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {contacts?.map(contact => (
            <Link key={contact.id} href={`/contatos/${contact.id}`}>
              <Card className="hover:border-primary cursor-pointer transition-colors h-full">
                <CardContent className="p-5 flex flex-col justify-between h-full">
                  <div>
                    <CardTitle className="mb-2">{contact.name}</CardTitle>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      {contact.email && <div className="flex items-center gap-2"><Mail className="w-3 h-3"/> {contact.email}</div>}
                      {contact.whatsapp && <div className="flex items-center gap-2"><MessageCircle className="w-3 h-3 text-green-600"/> {contact.whatsapp}</div>}
                    </div>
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
