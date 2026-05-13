import { eq, inArray, desc } from "drizzle-orm";
import {
  db,
  tasksTable,
  subjectsTable,
  contactsTable,
  taskContactsTable,
  messagesTable,
} from "@workspace/db";

function publicAudioUrl(objectPath: string | null): string | null {
  if (!objectPath) return null;
  if (objectPath.startsWith("/objects/")) return `/api/storage${objectPath}`;
  return objectPath;
}

export type TaskShape = {
  id: number;
  title: string;
  notes: string | null;
  status: string;
  priority: string;
  dueAt: Date | null;
  completedAt: Date | null;
  subject: { id: number; name: string; color: string };
  contacts: Array<{
    id: number;
    name: string;
    email: string | null;
    whatsapp: string | null;
    avatarUrl: string | null;
  }>;
  hasAudio: boolean;
  audioUrl: string | null;
  completionNote: string | null;
  completionAudioUrl: string | null;
  createdAt: Date;
};

export async function buildTasks(taskIds: number[]): Promise<TaskShape[]> {
  if (taskIds.length === 0) return [];
  const rows = await db
    .select({
      task: tasksTable,
      subject: subjectsTable,
    })
    .from(tasksTable)
    .innerJoin(subjectsTable, eq(subjectsTable.id, tasksTable.subjectId))
    .where(inArray(tasksTable.id, taskIds));

  const contactRows = await db
    .select({
      taskId: taskContactsTable.taskId,
      contact: contactsTable,
    })
    .from(taskContactsTable)
    .innerJoin(contactsTable, eq(contactsTable.id, taskContactsTable.contactId))
    .where(inArray(taskContactsTable.taskId, taskIds));

  const contactsByTask = new Map<number, TaskShape["contacts"]>();
  for (const r of contactRows) {
    const list = contactsByTask.get(r.taskId) ?? [];
    list.push({
      id: r.contact.id,
      name: r.contact.name,
      email: r.contact.email,
      whatsapp: r.contact.whatsapp,
      avatarUrl: r.contact.avatarUrl,
    });
    contactsByTask.set(r.taskId, list);
  }

  return rows.map((r) => ({
    id: r.task.id,
    title: r.task.title,
    notes: r.task.notes,
    status: r.task.status,
    priority: r.task.priority,
    dueAt: r.task.dueAt,
    completedAt: r.task.completedAt,
    subject: {
      id: r.subject.id,
      name: r.subject.name,
      color: r.subject.color,
    },
    contacts: contactsByTask.get(r.task.id) ?? [],
    hasAudio: Boolean(r.task.audioObjectPath),
    audioUrl: publicAudioUrl(r.task.audioObjectPath),
    completionNote: r.task.completionNote,
    completionAudioUrl: publicAudioUrl(r.task.completionAudioObjectPath),
    createdAt: r.task.createdAt,
  }));
}

export async function loadTaskById(id: number): Promise<TaskShape | null> {
  const list = await buildTasks([id]);
  return list[0] ?? null;
}

export async function loadTaskDetail(id: number) {
  const task = await loadTaskById(id);
  if (!task) return null;
  const messageRows = await db
    .select({ message: messagesTable, contact: contactsTable })
    .from(messagesTable)
    .leftJoin(contactsTable, eq(contactsTable.id, messagesTable.contactId))
    .where(eq(messagesTable.taskId, id))
    .orderBy(desc(messagesTable.createdAt));
  const messages = messageRows.map((r) => ({
    ...r.message,
    contact: r.contact
      ? {
          id: r.contact.id,
          name: r.contact.name,
          email: r.contact.email,
          whatsapp: r.contact.whatsapp,
          avatarUrl: r.contact.avatarUrl,
        }
      : undefined,
  }));
  return { ...task, messages };
}
