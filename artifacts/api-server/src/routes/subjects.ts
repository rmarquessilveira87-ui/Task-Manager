import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, subjectsTable, tasksTable } from "@workspace/db";
import {
  CreateSubjectBody,
  UpdateSubjectBody,
  UpdateSubjectParams,
  DeleteSubjectParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function listWithCounts() {
  const rows = await db
    .select({
      id: subjectsTable.id,
      name: subjectsTable.name,
      color: subjectsTable.color,
      createdAt: subjectsTable.createdAt,
      taskCount: sql<number>`count(${tasksTable.id})::int`,
      openTaskCount: sql<number>`count(case when ${tasksTable.status} = 'open' then 1 end)::int`,
    })
    .from(subjectsTable)
    .leftJoin(tasksTable, eq(tasksTable.subjectId, subjectsTable.id))
    .groupBy(subjectsTable.id)
    .orderBy(subjectsTable.name);
  return rows;
}

router.get("/subjects", async (_req, res): Promise<void> => {
  const rows = await listWithCounts();
  res.json(rows);
});

router.post("/subjects", async (req, res): Promise<void> => {
  const parsed = CreateSubjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [created] = await db
    .insert(subjectsTable)
    .values({
      name: parsed.data.name,
      ...(parsed.data.color ? { color: parsed.data.color } : {}),
    })
    .returning();
  res.status(201).json({
    id: created.id,
    name: created.name,
    color: created.color,
    taskCount: 0,
    openTaskCount: 0,
    createdAt: created.createdAt,
  });
});

router.patch("/subjects/:id", async (req, res): Promise<void> => {
  const params = UpdateSubjectParams.safeParse(req.params);
  const body = UpdateSubjectBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Requisição inválida" });
    return;
  }
  const update: Record<string, unknown> = {};
  if (body.data.name !== undefined) update.name = body.data.name;
  if (body.data.color !== undefined) update.color = body.data.color;
  const [updated] = await db
    .update(subjectsTable)
    .set(update)
    .where(eq(subjectsTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Assunto não encontrado" });
    return;
  }
  const rows = await listWithCounts();
  const found = rows.find((r) => r.id === updated.id);
  res.json(found);
});

router.delete("/subjects/:id", async (req, res): Promise<void> => {
  const params = DeleteSubjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  try {
    const [deleted] = await db
      .delete(subjectsTable)
      .where(eq(subjectsTable.id, params.data.id))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: "Assunto não encontrado" });
      return;
    }
    res.sendStatus(204);
  } catch (err) {
    req.log.warn({ err }, "Failed to delete subject");
    res.status(409).json({
      error:
        "Não é possível excluir o assunto: existem tarefas vinculadas. Reatribua as tarefas primeiro.",
    });
  }
});

export default router;
