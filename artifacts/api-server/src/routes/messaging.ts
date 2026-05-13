import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, contactsTable, messagesTable } from "@workspace/db";
import {
  SendEmailBody,
  SendWhatsappBody,
  ListMessageLogsQueryParams,
} from "@workspace/api-zod";
import {
  emailEnabled,
  emailFrom,
  whatsappEnabled,
  whatsappFrom,
  sendEmailMessage,
  sendWhatsappMessage,
} from "../lib/messaging";

const router: IRouter = Router();

function shapeMessage(
  message: typeof messagesTable.$inferSelect,
  contact: typeof contactsTable.$inferSelect | null,
) {
  return {
    ...message,
    contact: contact
      ? {
          id: contact.id,
          name: contact.name,
          email: contact.email,
          whatsapp: contact.whatsapp,
          avatarUrl: contact.avatarUrl,
        }
      : undefined,
  };
}

router.get("/messaging/status", async (_req, res): Promise<void> => {
  res.json({
    emailEnabled: emailEnabled(),
    whatsappEnabled: whatsappEnabled(),
    emailFrom: emailFrom(),
    whatsappFrom: whatsappFrom(),
  });
});

router.get("/messaging/logs", async (req, res): Promise<void> => {
  const params = ListMessageLogsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const conds = [];
  if (params.data.contactId)
    conds.push(eq(messagesTable.contactId, params.data.contactId));
  if (params.data.taskId)
    conds.push(eq(messagesTable.taskId, params.data.taskId));
  const limit = params.data.limit ?? 50;
  const rows = await db
    .select({ message: messagesTable, contact: contactsTable })
    .from(messagesTable)
    .leftJoin(contactsTable, eq(contactsTable.id, messagesTable.contactId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit);
  res.json(rows.map((r) => shapeMessage(r.message, r.contact)));
});

router.post("/messaging/send-email", async (req, res): Promise<void> => {
  const parsed = SendEmailBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [contact] = await db
    .select()
    .from(contactsTable)
    .where(eq(contactsTable.id, parsed.data.contactId));
  if (!contact) {
    res.status(404).json({ error: "Contato não encontrado" });
    return;
  }
  if (!contact.email) {
    res
      .status(400)
      .json({ error: "Este contato não possui um email cadastrado." });
    return;
  }
  const result = await sendEmailMessage({
    to: contact.email,
    subject: parsed.data.subject,
    body: parsed.data.body,
  });
  const [logged] = await db
    .insert(messagesTable)
    .values({
      channel: "email",
      status: result.ok ? "sent" : "failed",
      recipient: contact.email,
      subject: parsed.data.subject,
      body: parsed.data.body,
      errorMessage: result.ok ? null : result.error ?? null,
      contactId: contact.id,
      taskId: parsed.data.taskId ?? null,
    })
    .returning();
  if (!result.ok) {
    res.status(502).json({
      error: result.error ?? "Falha ao enviar email.",
      log: shapeMessage(logged, contact),
    });
    return;
  }
  res.json(shapeMessage(logged, contact));
});

router.post("/messaging/send-whatsapp", async (req, res): Promise<void> => {
  const parsed = SendWhatsappBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [contact] = await db
    .select()
    .from(contactsTable)
    .where(eq(contactsTable.id, parsed.data.contactId));
  if (!contact) {
    res.status(404).json({ error: "Contato não encontrado" });
    return;
  }
  if (!contact.whatsapp) {
    res
      .status(400)
      .json({ error: "Este contato não possui um WhatsApp cadastrado." });
    return;
  }
  const result = await sendWhatsappMessage({
    to: contact.whatsapp,
    body: parsed.data.body,
  });
  const [logged] = await db
    .insert(messagesTable)
    .values({
      channel: "whatsapp",
      status: result.ok ? "sent" : "failed",
      recipient: contact.whatsapp,
      subject: null,
      body: parsed.data.body,
      errorMessage: result.ok ? null : result.error ?? null,
      contactId: contact.id,
      taskId: parsed.data.taskId ?? null,
    })
    .returning();
  if (!result.ok) {
    res.status(502).json({
      error: result.error ?? "Falha ao enviar WhatsApp.",
      log: shapeMessage(logged, contact),
    });
    return;
  }
  res.json(shapeMessage(logged, contact));
});

export default router;
