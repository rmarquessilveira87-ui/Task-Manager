import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  useUpdateContact,
  getListContactsQueryKey,
  getGetContactQueryKey,
  getGetOverviewSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  email: z.string().email("E-mail inválido").or(z.literal("")).optional(),
  whatsapp: z.string().optional(),
  avatarUrl: z.string().url("URL inválida").or(z.literal("")).optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ContactLike {
  id: number;
  name: string;
  email?: string | null;
  whatsapp?: string | null;
  avatarUrl?: string | null;
  notes?: string | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: ContactLike;
}

export function EditContactDialog({ open, onOpenChange, contact }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateContact = useUpdateContact();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: contact.name,
      email: contact.email ?? "",
      whatsapp: contact.whatsapp ?? "",
      avatarUrl: contact.avatarUrl ?? "",
      notes: contact.notes ?? "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: contact.name,
        email: contact.email ?? "",
        whatsapp: contact.whatsapp ?? "",
        avatarUrl: contact.avatarUrl ?? "",
        notes: contact.notes ?? "",
      });
    }
  }, [open, contact, form]);

  const onSubmit = async (values: FormValues) => {
    try {
      await updateContact.mutateAsync({
        id: contact.id,
        data: {
          name: values.name,
          email: values.email ? values.email : null,
          whatsapp: values.whatsapp ? values.whatsapp : null,
          avatarUrl: values.avatarUrl ? values.avatarUrl : null,
          notes: values.notes ? values.notes : null,
        },
      });
      queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
      queryClient.invalidateQueries({
        queryKey: getGetContactQueryKey(contact.id),
      });
      queryClient.invalidateQueries({
        queryKey: getGetOverviewSummaryQueryKey(),
      });
      toast({ title: "Pessoa atualizada" });
      onOpenChange(false);
    } catch {
      toast({ title: "Erro ao atualizar", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar pessoa</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                    <Input {...field} placeholder="+55 11 9 9999-9999" />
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
                    <Input {...field} placeholder="https://..." />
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
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={updateContact.isPending}>
                {updateContact.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
