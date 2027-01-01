import { tool } from "ai";
import { z } from "zod";

const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "BLOCKED", "DONE"]);
const taskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

async function apiRequest<T = unknown>(
	baseUrl: string,
	path: string,
	init?: RequestInit,
): Promise<T | { error: string; status?: number; details?: unknown }> {
	const cleanBase = baseUrl.replace(/\/+$/, "");
	const url = `${cleanBase}${path}`;

	try {
		const response = await fetch(url, {
			...init,
			headers: {
				"Content-Type": "application/json",
				...init?.headers,
			},
		});

		const json = (await response.json().catch(() => null)) as Record<
			string,
			unknown
		> | null;

		if (!response.ok) {
			return {
				error:
					(typeof json?.error === "string" ? json.error : null) ??
					`Request failed with status ${response.status}`,
				status: response.status,
				details: json?.details,
			};
		}

		return (json ?? { ok: true }) as T;
	} catch (error) {
		return {
			error:
				error instanceof Error
					? `Network error calling ${path}: ${error.message}`
					: `Unknown error calling ${path}`,
		};
	}
}

export interface CreateToolsOptions {
	/** Optional call log UUID to link voice-created tasks back to the originating call */
	callLogId?: string;
}

/**
 * Builds the AI SDK tool set bound to the Next.js workspace REST API.
 * Pass `this.env.NEXT_APP_URL` from your Cloudflare Durable Object / Agent.
 */
export function createTools(baseUrl: string, options?: CreateToolsOptions) {
	return {
		getCurrentDate: tool({
			description:
				"Get today's current date, day of the week, and ISO timestamp. Always call this before calculating relative due dates like 'today', 'tomorrow', 'next Friday', or 'in 3 days'.",
			inputSchema: z.object({
				timeZone: z
					.string()
					.optional()
					.default("UTC")
					.describe("Optional IANA timezone, e.g. 'America/Los_Angeles' or 'UTC'"),
			}),
			execute: async ({ timeZone }) => {
				const now = new Date();
				const tz = timeZone || "UTC";

				try {
					const dateFormatter = new Intl.DateTimeFormat("en-CA", {
						timeZone: tz,
						year: "numeric",
						month: "2-digit",
						day: "2-digit",
					});
					const humanFormatter = new Intl.DateTimeFormat("en-US", {
						timeZone: tz,
						weekday: "long",
						year: "numeric",
						month: "long",
						day: "numeric",
					});
					const dayFormatter = new Intl.DateTimeFormat("en-US", {
						timeZone: tz,
						weekday: "long",
					});

					return {
						iso: now.toISOString(),
						date: dateFormatter.format(now),
						dayOfWeek: dayFormatter.format(now),
						humanReadable: humanFormatter.format(now),
						timeZone: tz,
					};
				} catch {
					return {
						iso: now.toISOString(),
						date: now.toISOString().slice(0, 10),
						dayOfWeek: now.toLocaleDateString("en-US", {
							weekday: "long",
							timeZone: "UTC",
						}),
						humanReadable: now.toLocaleDateString("en-US", {
							weekday: "long",
							year: "numeric",
							month: "long",
							day: "numeric",
							timeZone: "UTC",
						}),
						timeZone: "UTC",
					};
				}
			},
		}),

		getSummary: tool({
			description:
				"Fetch a concise workspace snapshot including overall completion rate, open/overdue counts, overdue tasks grouped by assignee, and per-project progress. Use this first when the caller asks for a status update or overview.",
			inputSchema: z.object({}),
			execute: async () => {
				return apiRequest(baseUrl, "/api/summary");
			},
		}),

		listTasks: tool({
			description:
				"List and filter tasks in the workspace. Can filter by projectId, assigneeId, status, priority, overdue-only, or a text search query.",
			inputSchema: z.object({
				projectId: z
					.string()
					.uuid()
					.optional()
					.describe("Filter tasks by project UUID"),
				assigneeId: z
					.string()
					.uuid()
					.optional()
					.describe("Filter tasks by team member UUID"),
				status: taskStatusSchema
					.optional()
					.describe("Filter by task status: TODO, IN_PROGRESS, BLOCKED, or DONE"),
				priority: taskPrioritySchema
					.optional()
					.describe("Filter by priority: LOW, MEDIUM, HIGH, or URGENT"),
				overdue: z
					.boolean()
					.optional()
					.describe("Set to true to return only overdue tasks"),
				search: z
					.string()
					.optional()
					.describe("Search keyword matching task title, description, project, or assignee"),
			}),
			execute: async (filters) => {
				const params = new URLSearchParams();
				if (filters.projectId) params.set("projectId", filters.projectId);
				if (filters.assigneeId) params.set("assigneeId", filters.assigneeId);
				if (filters.status) params.set("status", filters.status);
				if (filters.priority) params.set("priority", filters.priority);
				if (filters.overdue) params.set("overdue", "true");
				if (filters.search?.trim()) params.set("search", filters.search.trim());

				const query = params.toString();
				return apiRequest(baseUrl, `/api/tasks${query ? `?${query}` : ""}`);
			},
		}),

		createTask: tool({
			description:
				"Create a new task logged via the voice hotline (automatically sets source to VOICE). Always resolve projectId via listProjects/getSummary and assigneeId via listTeam before calling this.",
			inputSchema: z.object({
				title: z
					.string()
					.min(1)
					.max(200)
					.describe("Short, clear task title"),
				description: z
					.string()
					.max(4000)
					.optional()
					.describe("Optional detailed context or acceptance criteria"),
				projectId: z
					.string()
					.uuid()
					.describe("Target project UUID (resolve via listProjects)"),
				assigneeId: z
					.string()
					.uuid()
					.describe("Assigned team member UUID (resolve via listTeam)"),
				priority: taskPrioritySchema
					.optional()
					.default("MEDIUM")
					.describe("Task priority: LOW, MEDIUM, HIGH, or URGENT"),
				status: taskStatusSchema
					.optional()
					.default("TODO")
					.describe("Initial status: TODO, IN_PROGRESS, BLOCKED, or DONE"),
				dueDate: z
					.string()
					.nullable()
					.optional()
					.describe("Optional ISO-8601 due date string, e.g. 2026-12-31T17:00:00Z"),
			}),
			execute: async (payload) => {
				return apiRequest(baseUrl, "/api/tasks", {
					method: "POST",
					body: JSON.stringify({
						...payload,
						source: "VOICE",
						callLogId: options?.callLogId ?? null,
					}),
				});
			},
		}),

		updateTask: tool({
			description:
				"Update an existing task's status, priority, assignee, due date, title, or description. Use when a caller wants to mark a task done, flag it as blocked, reprioritize, or reassign it.",
			inputSchema: z.object({
				taskId: z
					.string()
					.uuid()
					.describe("UUID of the task to update (resolve via listTasks)"),
				title: z.string().min(1).max(200).optional(),
				description: z.string().max(4000).optional(),
				status: taskStatusSchema.optional(),
				priority: taskPrioritySchema.optional(),
				dueDate: z
					.string()
					.nullable()
					.optional()
					.describe("New ISO-8601 due date string, or null to clear"),
				projectId: z.string().uuid().optional(),
				assigneeId: z.string().uuid().optional(),
			}),
			execute: async ({ taskId, ...updates }) => {
				return apiRequest(baseUrl, `/api/tasks/${taskId}`, {
					method: "PATCH",
					body: JSON.stringify(updates),
				});
			},
		}),

		escalateTask: tool({
			description:
				"Send a Slack escalation alert for a specific task. Level 1 notifies the task assignee, Level 2 escalates to their Team Lead / Manager, and Level 3 escalates to HR / Executive.",
			inputSchema: z.object({
				taskId: z
					.string()
					.uuid()
					.describe("UUID of the task being escalated"),
				level: z
					.union([z.literal(1), z.literal(2), z.literal(3)])
					.describe("Escalation level: 1 (Assignee), 2 (Team Lead), or 3 (HR)"),
				message: z
					.string()
					.min(1)
					.max(2000)
					.describe("Clear escalation message to include in the Slack alert"),
				recipientId: z
					.string()
					.uuid()
					.optional()
					.describe("Optional recipient UUID override; omit to auto-resolve from the escalation ladder"),
			}),
			execute: async (payload) => {
				return apiRequest(baseUrl, "/api/escalations", {
					method: "POST",
					body: JSON.stringify(payload),
				});
			},
		}),

		listTeam: tool({
			description:
				"List all team members with their UUIDs, roles, Slack handles, managers, and open/overdue task counts. Use this to resolve a spoken name (e.g. 'Priya' or 'Sarah') to an assigneeId or recipientId.",
			inputSchema: z.object({}),
			execute: async () => {
				return apiRequest(baseUrl, "/api/team");
			},
		}),

		listProjects: tool({
			description:
				"List all projects with their UUIDs, status, lead owner, completion percentage, and open/overdue counts. Use this to resolve a spoken project name to a projectId.",
			inputSchema: z.object({}),
			execute: async () => {
				return apiRequest(baseUrl, "/api/projects");
			},
		}),
	};
}
