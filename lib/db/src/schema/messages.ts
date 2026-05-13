import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";
import { contactsTable } from "./contacts";
import { tasksTable } from "./tasks";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  channel: text("channel").notNull(),
  status: text("status").notNull(),
  recipient: text("recipient").notNull(),
  subject: text("subject"),
  body: text("body").notNull(),
  errorMessage: text("error_message"),
  contactId: integer("contact_id").references(() => contactsTable.id, {
    onDelete: "set null",
  }),
  taskId: integer("task_id").references(() => tasksTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Message = typeof messagesTable.$inferSelect;
