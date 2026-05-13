import { Router, type IRouter } from "express";
import { eq, and, or, inArray, desc, ilike } from "drizzle-orm";
import {
  db,
  tasksTable,
  taskContactsTable,
  subjectsTable,
  contactsTable,
} from "@workspace/db";
import {
  CreateTaskBody,
  UpdateTaskBody,
  UpdateTaskParams,
  GetTaskParams,
  DeleteTaskParams,
  CompleteTaskBody,
  CompleteTaskParams,
  ReopenTaskParams,
  ListTasksQueryParams,
  SuggestTaskFieldsBody,
} from "@workspace/api-zod";
import { buildTasks, loadTaskDetail } from "../lib/taskLoader";
import { suggestTaskFromText } from "../lib/suggestion";

const router: IRouter = Router();

router.post("/tasks/suggest", async (req, res): Promise<void> => {
  const parsed = SuggestTaskFieldsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const [subjects, contacts] = await Promise.all([
      db
        .select({ id: subjectsTable.id, name: subjectsTable.name })
        .from(subjectsTable),
      db
        .select({ id: contactsTable.id, name: contactsTable.name })
        .from(contactsTable),
    ]);
    const suggestion = await suggestTaskFromText(
      parsed.data.text,
      subjects,
      contacts,
    );
    res.json(suggestion);
  } catch (err) {
    req.log.error({ err }, "Suggestion failed");
    res
      .status(500)
      .json({ error: "Não foi possível interpretar o texto. Tente novamente." });
  }
});

router.get("/tasks", async (req, res): Promise<void> => {
  const params = ListTasksQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const conds = [] as ReturnType<typeof eq>[];
  if (params.data.status && params.data.status !== "all") {
    conds.push(eq(tasksTable.status, params.data.status));
  }
  if (params.data.subjectId) {
    conds.push(eq(tasksTable.subjectId, params.data.subjectId));
  }
  if (params.data.search && params.data.search.trim()) {
    const like = `%${params.data.search.trim()}%`;
    conds.push(
      or(ilike(tasksTable.title, like), ilike(tasksTable.notes, like))!,
    );
  }
  let taskIds: number[];
  if (params.data.contactId) {
    const idsRows = await db
      .select({ id: tasksTable.id })
      .from(tasksTable)
      .innerJoin(
        taskContactsTable,
        eq(taskContactsTable.taskId, tasksTable.id),
      )
      .where(
        and(
          eq(taskContactsTable.contactId, params.data.contactId),
          ...(conds.length ? conds : []),
        ),
      )
      .orderBy(desc(tasksTable.createdAt));
    taskIds = idsRows.map((r) => r.id);
  } else {
    const idsRows = await db
      .select({ id: tasksTable.id })
      .from(tasksTable)
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(tasksTable.createdAt));
    taskIds = idsRows.map((r) => r.id);
  }
  const tasks = await buildTasks(taskIds);
  tasks.sort(
    (a, b) =>
      taskIds.indexOf(a.id) - taskIds.indexOf(b.id),
  );
  res.json(tasks);
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [subject] = await db
    .select()
    .from(subjectsTable)
    .where(eq(subjectsTable.id, parsed.data.subjectId));
  if (!subject) {
    res.status(400).json({ error: "Assunto inválido" });
    return;
  }
  if (parsed.data.contactIds?.length) {
    const found = await db
      .select({ id: contactsTable.id })
      .from(contactsTable)
      .where(inArray(contactsTable.id, parsed.data.contactIds));
    if (found.length !== new Set(parsed.data.contactIds).size) {
      res.status(400).json({ error: "Um ou mais contatos não existem." });
      return;
    }
  }
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(tasksTable)
      .values({
        title: parsed.data.title,
        notes: parsed.data.notes ?? null,
        subjectId: parsed.data.subjectId,
        priority: parsed.data.priority ?? "normal",
        dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
        audioObjectPath: parsed.data.audioObjectPath ?? null,
      })
      .returning();
    if (parsed.data.contactIds?.length) {
      await tx.insert(taskContactsTable).values(
        parsed.data.contactIds.map((cid) => ({
          taskId: row.id,
          contactId: cid,
        })),
      );
    }
    return row;
  });
  const detail = await loadTaskDetail(created.id);
  res.status(201).json(detail);
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const detail = await loadTaskDetail(params.data.id);
  if (!detail) {
    res.status(404).json({ error: "Tarefa não encontrada" });
    return;
  }
  res.json(detail);
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  const body = UpdateTaskBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Requisição inválida" });
    return;
  }
  const update: Record<string, unknown> = {};
  if (body.data.title !== undefined) update.title = body.data.title;
  if (body.data.notes !== undefined) update.notes = body.data.notes;
  if (body.data.subjectId !== undefined) {
    const subj = await db
      .select({ id: subjectsTable.id })
      .from(subjectsTable)
      .where(eq(subjectsTable.id, body.data.subjectId));
    if (subj.length === 0) {
      res.status(400).json({ error: "Assunto não encontrado." });
      return;
    }
    update.subjectId = body.data.subjectId;
  }
  if (body.data.priority !== undefined) update.priority = body.data.priority;
  if (body.data.dueAt !== undefined) {
    update.dueAt = body.data.dueAt ? new Date(body.data.dueAt) : null;
  }
  if (body.data.contactIds && body.data.contactIds.length) {
    const found = await db
      .select({ id: contactsTable.id })
      .from(contactsTable)
      .where(inArray(contactsTable.id, body.data.contactIds));
    if (found.length !== new Set(body.data.contactIds).size) {
      res.status(400).json({ error: "Um ou mais contatos não existem." });
      return;
    }
  }
  await db.transaction(async (tx) => {
    if (Object.keys(update).length) {
      await tx
        .update(tasksTable)
        .set(update)
        .where(eq(tasksTable.id, params.data.id));
    }
    if (body.data.contactIds) {
      await tx
        .delete(taskContactsTable)
        .where(eq(taskContactsTable.taskId, params.data.id));
      if (body.data.contactIds.length) {
        await tx.insert(taskContactsTable).values(
          body.data.contactIds.map((cid) => ({
            taskId: params.data.id,
            contactId: cid,
          })),
        );
      }
    }
  });
  const detail = await loadTaskDetail(params.data.id);
  if (!detail) {
    res.status(404).json({ error: "Tarefa não encontrada" });
    return;
  }
  res.json(detail);
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(taskContactsTable)
    .where(eq(taskContactsTable.taskId, params.data.id));
  const [deleted] = await db
    .delete(tasksTable)
    .where(eq(tasksTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Tarefa não encontrada" });
    return;
  }
  res.sendStatus(204);
});

router.post("/tasks/:id/complete", async (req, res): Promise<void> => {
  const params = CompleteTaskParams.safeParse(req.params);
  const body = CompleteTaskBody.safeParse(req.body ?? {});
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Requisição inválida" });
    return;
  }
  const [updated] = await db
    .update(tasksTable)
    .set({
      status: "completed",
      completedAt: new Date(),
      completionNote: body.data.note ?? null,
      completionAudioObjectPath: body.data.audioObjectPath ?? null,
    })
    .where(eq(tasksTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Tarefa não encontrada" });
    return;
  }
  const detail = await loadTaskDetail(updated.id);
  res.json(detail);
});

router.post("/tasks/:id/reopen", async (req, res): Promise<void> => {
  const params = ReopenTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [updated] = await db
    .update(tasksTable)
    .set({ status: "open", completedAt: null })
    .where(eq(tasksTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Tarefa não encontrada" });
    return;
  }
  const detail = await loadTaskDetail(updated.id);
  res.json(detail);
});

export default router;
