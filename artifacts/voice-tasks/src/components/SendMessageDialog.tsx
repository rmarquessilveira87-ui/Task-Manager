import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  useSendEmail,
  useSendWhatsapp,
  getListMessageLogsQueryKey,
  getGetTaskQueryKey,
  getGetContactQueryKey,
  getGetRecentActivityQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export type SendChannel = "email" | "whatsapp";

export type SendDialogContact = {
  id: number;
  name: string;
  email?: string | null;
  whatsapp?: string | null;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channel: SendChannel | null;
  contact: SendDialogContact | null;
  taskId?: number;
  defaultSubject?: string;
  defaultBody?: string;
}

export function SendMessageDialog({
  open,
  onOpenChange,
  channel,
  contact,
  taskId,
  defaultSubject,
  defaultBody,
}: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const sendEmail = useSendEmail();
  const sendWhatsapp = useSendWhatsapp();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (open) {
      setSubject(defaultSubject ?? "");
      setBody(defaultBody ?? "");
    }
  }, [open, defaultSubject, defaultBody]);

  if (!channel || !contact) return null;

  const recipient =
    channel === "email" ? contact.email : contact.whatsapp;
  const isPending = sendEmail.isPending || sendWhatsapp.isPending;

  const handleSubmit = async () => {
    try {
      if (channel === "email") {
        await sendEmail.mutateAsync({
          data: {
            contactId: contact.id,
            taskId,
            subject: subject.trim(),
            body: body.trim(),
          },
        });
      } else {
        await sendWhatsapp.mutateAsync({
          data: {
            contactId: contact.id,
            taskId,
            body: body.trim(),
          },
        });
      }
      toast({
        title:
          channel === "email"
            ? "Email enviado"
            : "Mensagem enviada no WhatsApp",
      });
      queryClient.invalidateQueries({
        queryKey: getListMessageLogsQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getGetRecentActivityQueryKey(),
      });
      if (taskId) {
        queryClient.invalidateQueries({
          queryKey: getGetTaskQueryKey(taskId),
        });
      }
      queryClient.invalidateQueries({
        queryKey: getGetContactQueryKey(contact.id),
      });
      onOpenChange(false);
    } catch (err) {
      const msg = (err as Error)?.message ?? "Falha ao enviar mensagem.";
      toast({ title: "Erro ao enviar", description: msg, variant: "destructive" });
    }
  };

  const title =
    channel === "email"
      ? `Enviar email para ${contact.name}`
      : `Enviar WhatsApp para ${contact.name}`;
  const recipientLabel =
    channel === "email" ? "Endereço de email" : "Número de WhatsApp";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Revise a mensagem antes de enviar.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">{recipientLabel}</label>
            <Input value={recipient ?? ""} disabled readOnly />
          </div>
          {channel === "email" && (
            <div className="space-y-1">
              <label className="text-sm font-medium">Assunto</label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Assunto do email"
              />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-sm font-medium">Mensagem</label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              placeholder="Escreva sua mensagem..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              isPending ||
              !body.trim() ||
              !recipient ||
              (channel === "email" && !subject.trim())
            }
          >
            {isPending ? "Enviando..." : "Enviar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
