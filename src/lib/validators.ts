import { z } from "zod";

export const taskStatusValues = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"] as const;
export const taskPriorityValues = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const taskSourceValues = ["WEB", "VOICE"] as const;
export const projectStatusValues = [
  "ACTIVE",
  "AT_RISK",
  "ON_HOLD",
  "COMPLETED",
] as const;

const nullableDateSchema = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    const parsed = val instanceof Date ? val : new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  });

// Projects
export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  status: z.enum(projectStatusValues).optional().default("ACTIVE"),
  ownerId: z.string().uuid("Valid owner is required"),
  targetDate: nullableDateSchema,
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(projectStatusValues).optional(),
  ownerId: z.string().uuid().optional(),
  targetDate: nullableDateSchema,
});

// Tasks
export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(200),
  description: z.string().trim().max(4000).optional().default(""),
  status: z.enum(taskStatusValues).optional().default("TODO"),
  priority: z.enum(taskPriorityValues).optional().default("MEDIUM"),
  dueDate: nullableDateSchema,
  source: z.enum(taskSourceValues).optional().default("WEB"),
  callLogId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid("Valid project is required"),
  assigneeId: z.string().uuid("Valid assignee is required"),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(4000).optional(),
  status: z.enum(taskStatusValues).optional(),
  priority: z.enum(taskPriorityValues).optional(),
  dueDate: nullableDateSchema,
  projectId: z.string().uuid().optional(),
  assigneeId: z.string().uuid().optional(),
});

// Team Members
export const createTeamMemberSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  role: z.string().trim().min(1, "Role is required").max(100),
  email: z.string().trim().email("Valid email is required").max(180),
  phone: z.string().trim().min(3, "Phone number is required").max(40),
  slackHandle: z.string().trim().min(1, "Slack handle is required").max(80),
  managerId: z
    .union([z.string().uuid(), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" ? null : v ?? null)),
  avatarUrl: z.string().url().nullable().optional(),
});

export const updateTeamMemberSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().max(180).optional(),
  phone: z.string().trim().min(3).max(40).optional(),
  slackHandle: z.string().trim().min(1).max(80).optional(),
  managerId: z
    .union([z.string().uuid(), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" ? null : v)),
  avatarUrl: z.string().url().nullable().optional(),
});

// Escalations
export const createEscalationSchema = z.object({
  taskId: z.string().uuid("Valid taskId is required"),
  recipientId: z.string().uuid().optional(),
  level: z.coerce.number().int().min(1).max(3),
  message: z.string().trim().min(1, "Escalation message is required").max(2000),
});

// Call Logs
export const callActionSchema = z.object({
  tool: z.string().min(1),
  summary: z.string().min(1),
  params: z.record(z.unknown()).optional(),
  result: z.record(z.unknown()).optional(),
  taskId: z.string().uuid().optional(),
  escalationId: z.string().uuid().optional(),
  timestamp: z.string().optional(),
});

export const createCallLogSchema = z.object({
  callerPhone: z.string().trim().min(3).max(40),
  durationSeconds: z.coerce.number().int().min(0).default(0),
  summary: z.string().trim().min(1).max(2000),
  transcript: z.string().trim().min(1),
  actionsTaken: z.array(callActionSchema).optional().default([]),
});

// Settings
export const escalationRuleSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  label: z.string().trim().min(1).max(120),
  targetRole: z.string().trim().min(1).max(120),
  triggerDescription: z.string().trim().min(1).max(500),
  channelNote: z.string().trim().max(120).default(""),
});

export const updateSettingsSchema = z.object({
  twilioPhoneNumber: z.string().trim().max(40).nullable().optional(),
  escalationRules: z.array(escalationRuleSchema).length(3).optional(),
});

export const uuidParamSchema = z.string().uuid("Invalid UUID");
