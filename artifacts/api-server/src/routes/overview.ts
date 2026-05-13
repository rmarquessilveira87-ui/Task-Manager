import { Router, type IRouter } from "express";
import { eq, sql, desc, and, gte } from "drizzle-orm";
import {
  db,
  tasksTable,
  subjectsTable,
  contactsTable,
  messagesTable,
} from "@workspace/db";
import { buildTasks } from "../lib/taskLoader";

const router: IRouter = Router();

router.get("/overview/summary", async (_req, res): Promise<void> => {
  const [counts] = await db
    .select({
      openTasks: sql<number>`count(case when status = 'open' then 1 end)::int`,
      completedTasks: sql<number>`count(case when status = 'completed' then 1 end)::int`,
      totalTasks: sql<number>`count(*)::int`,
    })
    .from(tasksTable);
  const [{ totalContacts }] = await db
    .select({ totalContacts: sql<number>`count(*)::int` })
    .from(contactsTable);
  const [{ totalSubjects }] = await db
    .select({ totalSubjects: sql<number>`count(*)::int` })
    .from(subjectsTable);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const [{ completedToday }] = await db
    .select({ completedToday: sql<number>`count(*)::int` })
    .from(tasksTable)
    .where(
      and(
        eq(tasksTable.status, "completed"),
        gte(tasksTable.completedAt, startOfDay),
      ),
    );

  const priorityRows = await db
    .select({
      priority: tasksTable.priority,
      count: sql<number>`count(*)::int`,
    })
    .from(tasksTable)
    .where(eq(tasksTable.status, "open"))
    .groupBy(tasksTable.priority);
  const priorityMap = new Map(priorityRows.map((r) => [r.priority, r.count]));

  const subjectRows = await db
    .select({
      subjectId: subjectsTable.id,
      name: subjectsTable.name,
      color: subjectsTable.color,
      count: sql<number>`count(case when ${tasksTable.status} = 'open' then 1 end)::int`,
    })
    .from(subjectsTable)
    .leftJoin(tasksTable, eq(tasksTable.subjectId, subjectsTable.id))
    .groupBy(subjectsTable.id)
    .orderBy(subjectsTable.name);

  res.json({
    openTasks: counts?.openTasks ?? 0,
    completedTasks: counts?.completedTasks ?? 0,
    totalTasks: counts?.totalTasks ?? 0,
    totalContacts,
    totalSubjects,
    completedToday,
    openByPriority: (["high", "normal", "low"] as const).map((p) => ({
      priority: p,
      count: priorityMap.get(p) ?? 0,
    })),
    openBySubject: subjectRows.map((s) => ({
      subjectId: s.subjectId,
      name: s.name,
      color: s.color,
      count: s.count,
    })),
  });
});

router.get("/overview/upcoming", async (_req, res): Promise<void> => {
  const idsRows = await db
    .select({ id: tasksTable.id })
    .from(tasksTable)
    .where(eq(tasksTable.status, "open"))
    .orderBy(
      sql`case when ${tasksTable.dueAt} is null then 1 else 0 end, ${tasksTable.dueAt} asc, ${tasksTable.createdAt} desc`,
    )
    .limit(10);
  const tasks = await buildTasks(idsRows.map((r) => r.id));
  tasks.sort((a, b) => idsRows.findIndex((r) => r.id === a.id) - idsRows.findIndex((r) => r.id === b.id));
  res.json(tasks);
});

router.get("/overview/recent-activity", async (_req, res): Promise<void> => {
  const taskRows = await db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      status: tasksTable.status,
      createdAt: tasksTable.createdAt,
      completedAt: tasksTable.completedAt,
    })
    .from(tasksTable)
    .orderBy(desc(tasksTable.createdAt))
    .limit(20);
  const messageRows = await db
    .select({
      id: messagesTable.id,
      channel: messagesTable.channel,
      createdAt: messagesTable.createdAt,
      taskId: messagesTable.taskId,
      contactId: messagesTable.contactId,
      contactName: contactsTable.name,
      taskTitle: tasksTable.title,
    })
    .from(messagesTable)
    .leftJoin(contactsTable, eq(contactsTable.id, messagesTable.contactId))
    .leftJoin(tasksTable, eq(tasksTable.id, messagesTable.taskId))
    .orderBy(desc(messagesTable.createdAt))
    .limit(20);

  const entries: Array<{
    id: string;
    type: "task_created" | "task_completed" | "message_sent";
    occurredAt: Date;
    summary: string;
    taskId: number | null;
    taskTitle: string | null;
    contactName: string | null;
    channel: "email" | "whatsapp" | null;
  }> = [];

  for (const t of taskRows) {
    entries.push({
      id: `task-created-${t.id}`,
      type: "task_created",
      occurredAt: t.createdAt,
      summary: `Tarefa criada: ${t.title}`,
      taskId: t.id,
      taskTitle: t.title,
      contactName: null,
      channel: null,
    });
    if (t.completedAt && t.status === "completed") {
      entries.push({
        id: `task-completed-${t.id}`,
        type: "task_completed",
        occurredAt: t.completedAt,
        summary: `Tarefa concluída: ${t.title}`,
        taskId: t.id,
        taskTitle: t.title,
        contactName: null,
        channel: null,
      });
    }
  }
  for (const m of messageRows) {
    entries.push({
      id: `message-${m.id}`,
      type: "message_sent",
      occurredAt: m.createdAt,
      summary:
        m.channel === "email"
          ? `Email enviado para ${m.contactName ?? "contato"}`
          : `WhatsApp enviado para ${m.contactName ?? "contato"}`,
      taskId: m.taskId,
      taskTitle: m.taskTitle,
      contactName: m.contactName,
      channel: m.channel as "email" | "whatsapp",
    });
  }
  entries.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  res.json(entries.slice(0, 20));
});

export default router;
