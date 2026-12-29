import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// PostgreSQL Enums
export const taskStatusEnum = pgEnum("task_status", [
  "TODO",
  "IN_PROGRESS",
  "BLOCKED",
  "DONE",
]);

export const taskPriorityEnum = pgEnum("task_priority", [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
]);

export const taskSourceEnum = pgEnum("task_source", ["WEB", "VOICE"]);

export const escalationStatusEnum = pgEnum("escalation_status", [
  "SENT",
  "FAILED",
  "PENDING",
]);

// JSONB Types
export interface CallAction {
  tool: string;
  summary: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  taskId?: string;
  escalationId?: string;
  timestamp?: string;
}

export interface EscalationRule {
  level: 1 | 2 | 3;
  label: string;
  targetRole: string;
  triggerDescription: string;
  channelNote: string;
}

// Tables
export const teamMembers = pgTable("team_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  slackHandle: text("slack_handle").notNull(),
  managerId: uuid("manager_id").references((): AnyPgColumn => teamMembers.id, {
    onDelete: "set null",
  }),
  avatarUrl: text("avatar_url"),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("ACTIVE"),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => teamMembers.id, { onDelete: "restrict" }),
  targetDate: timestamp("target_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const callLogs = pgTable("call_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  callerPhone: text("caller_phone").notNull(),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  summary: text("summary").notNull(),
  transcript: text("transcript").notNull(),
  actionsTaken: jsonb("actions_taken").$type<CallAction[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: taskStatusEnum("status").notNull().default("TODO"),
  priority: taskPriorityEnum("priority").notNull().default("MEDIUM"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  source: taskSourceEnum("source").notNull().default("WEB"),
  callLogId: uuid("call_log_id").references(() => callLogs.id, {
    onDelete: "set null",
  }),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  assigneeId: uuid("assignee_id")
    .notNull()
    .references(() => teamMembers.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const escalations = pgTable("escalations", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  recipientId: uuid("recipient_id")
    .notNull()
    .references(() => teamMembers.id, { onDelete: "restrict" }),
  level: integer("level").notNull(),
  message: text("message").notNull(),
  slackResponse: text("slack_response"),
  status: escalationStatusEnum("status").notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const appSettings = pgTable("app_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  twilioPhoneNumber: text("twilio_phone_number"),
  escalationRules: jsonb("escalation_rules")
    .$type<EscalationRule[]>()
    .notNull()
    .default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Relations
export const teamMembersRelations = relations(teamMembers, ({ one, many }) => ({
  manager: one(teamMembers, {
    fields: [teamMembers.managerId],
    references: [teamMembers.id],
    relationName: "manager_reports",
  }),
  directReports: many(teamMembers, { relationName: "manager_reports" }),
  ownedProjects: many(projects),
  assignedTasks: many(tasks),
  receivedEscalations: many(escalations),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(teamMembers, {
    fields: [projects.ownerId],
    references: [teamMembers.id],
  }),
  tasks: many(tasks),
}));

export const callLogsRelations = relations(callLogs, ({ many }) => ({
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  assignee: one(teamMembers, {
    fields: [tasks.assigneeId],
    references: [teamMembers.id],
  }),
  callLog: one(callLogs, {
    fields: [tasks.callLogId],
    references: [callLogs.id],
  }),
  escalations: many(escalations),
}));

export const escalationsRelations = relations(escalations, ({ one }) => ({
  task: one(tasks, {
    fields: [escalations.taskId],
    references: [tasks.id],
  }),
  recipient: one(teamMembers, {
    fields: [escalations.recipientId],
    references: [teamMembers.id],
  }),
}));

// Inferred Types
export type TeamMember = typeof teamMembers.$inferSelect;
export type NewTeamMember = typeof teamMembers.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type CallLog = typeof callLogs.$inferSelect;
export type NewCallLog = typeof callLogs.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type Escalation = typeof escalations.$inferSelect;
export type NewEscalation = typeof escalations.$inferInsert;
export type AppSettings = typeof appSettings.$inferSelect;

export type TaskStatus = (typeof taskStatusEnum.enumValues)[number];
export type TaskPriority = (typeof taskPriorityEnum.enumValues)[number];
export type TaskSource = (typeof taskSourceEnum.enumValues)[number];
export type EscalationStatus = (typeof escalationStatusEnum.enumValues)[number];
