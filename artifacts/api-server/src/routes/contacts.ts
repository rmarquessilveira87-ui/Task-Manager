import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import {
  db,
  contactsTable,
  taskContactsTable,
  tasksTable,
  messagesTable,
  subjectsTable,
} from "@workspace/db";
import {
  CreateContactBody,
  UpdateContactBody,
  UpdateContactParams,
  DeleteContactParams,
  GetContactParams,
} from "@workspace/api-zod";
import { loadTaskById } from "../lib/taskLoader";

const router: IRouter = Router();

async function listWithCounts() {
  const rows = await db
    .select({
      id: contactsTable.id,
      name: contactsTable.name,
      email: contactsTable.email,
      whatsapp: contactsTable.whatsapp,
      role: contactsTable.role,
      avatarUrl: contactsTable.avatarUrl,
      notes: contactsTable.notes,
      createdAt: contactsTable.createdAt,
      taskCount: sql<number>`count(${taskContactsTable.taskId})::int`,
    })
    .from(contactsTable)
    .leftJoin(
      taskContactsTable,
      eq(taskContactsTable.contactId, contactsTable.id),
    )
    .groupBy(contactsTable.id)
    .orderBy(contactsTable.name);
  return rows;
}

router.get("/contacts", async (_req, res): Promise<void> => {
  const rows = await listWithCounts();
  res.json(rows);
});

router.post("/contacts", async (req, res): Promise<void> => {
  const parsed = CreateContactBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [created] = await db
    .insert(contactsTable)
    .values({
      name: parsed.data.name,
      email: parsed.data.email ?? null,
      whatsapp: parsed.data.whatsapp ?? null,
      role: parsed.data.role ?? null,
      avatarUrl: parsed.data.avatarUrl ?? null,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json({ ...created, taskCount: 0 });
});

router.get("/contacts/:id", async (req, res): Promise<void> => {
  const params = GetContactParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [contact] = await db
    .select()
    .from(contactsTable)
    .where(eq(contactsTable.id, params.data.id));
  if (!contact) {
    res.status(404).json({ error: "Contato não encontrado" });
    return;
  }
  const taskRows = await db
    .select({ id: tasksTable.id })
    .from(taskContactsTable)
    .innerJoin(tasksTable, eq(tasksTable.id, taskContactsTable.taskId))
    .where(eq(taskContactsTable.contactId, contact.id))
    .orderBy(desc(tasksTable.createdAt));
  const tasks = await Promise.all(taskRows.map((t) => loadTaskById(t.id)));

  const recentMessageRows = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.contactId, contact.id))
    .orderBy(desc(messagesTable.createdAt))
    .limit(20);

  const messageContact = {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    whatsapp: contact.whatsapp,
    avatarUrl: contact.avatarUrl,
  };
  const recentMessages = recentMessageRows.map((m) => ({
    ...m,
    contact: messageContact,
  }));

  void subjectsTable;
  res.json({
    ...contact,
    tasks: tasks.filter(Boolean),
    recentMessages,
  });
});

router.patch("/contacts/:id", async (req, res): Promise<void> => {
  const params = UpdateContactParams.safeParse(req.params);
  const body = UpdateContactBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const update: Record<string, unknown> = {};
  for (const k of [
    "name",
    "email",
    "whatsapp",
    "role",
    "avatarUrl",
    "notes",
  ] as const) {
    if (body.data[k] !== undefined) update[k] = body.data[k];
  }
  const [updated] = await db
    .update(contactsTable)
    .set(update)
    .where(eq(contactsTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Contato não encontrado" });
    return;
  }
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(taskContactsTable)
    .where(eq(taskContactsTable.contactId, updated.id));
  res.json({ ...updated, taskCount: count });
});

router.delete("/contacts/:id", async (req, res): Promise<void> => {
  const params = DeleteContactParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(contactsTable)
    .where(eq(contactsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Contato não encontrado" });
    return;
  }
  res.sendStatus(204);
});

export default router;
