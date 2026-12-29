import "dotenv/config";
import { db } from "./index";
import {
  teamMembers,
  projects,
  callLogs,
  tasks,
  escalations,
  appSettings,
  type EscalationRule,
} from "./schema";

// Deterministic UUIDs so re-running seed is idempotent
const IDS = {
  team: {
    hr: "10000000-0000-4000-8000-000000000001",
    lead: "10000000-0000-4000-8000-000000000002",
    eng1: "10000000-0000-4000-8000-000000000003",
    eng2: "10000000-0000-4000-8000-000000000004",
    designer: "10000000-0000-4000-8000-000000000005",
  },
  projects: {
    relay: "20000000-0000-4000-8000-000000000001",
    billing: "20000000-0000-4000-8000-000000000002",
    portal: "20000000-0000-4000-8000-000000000003",
  },
  calls: {
    c1: "30000000-0000-4000-8000-000000000001",
    c2: "30000000-0000-4000-8000-000000000002",
    c3: "30000000-0000-4000-8000-000000000003",
  },
  tasks: {
    t1: "40000000-0000-4000-8000-000000000001",
    t2: "40000000-0000-4000-8000-000000000002",
    t3: "40000000-0000-4000-8000-000000000003",
    t4: "40000000-0000-4000-8000-000000000004",
    t5: "40000000-0000-4000-8000-000000000005",
    t6: "40000000-0000-4000-8000-000000000006",
    t7: "40000000-0000-4000-8000-000000000007",
    t8: "40000000-0000-4000-8000-000000000008",
    t9: "40000000-0000-4000-8000-000000000009",
    t10: "40000000-0000-4000-8000-000000000010",
    t11: "40000000-0000-4000-8000-000000000011",
    t12: "40000000-0000-4000-8000-000000000012",
    t13: "40000000-0000-4000-8000-000000000013",
    t14: "40000000-0000-4000-8000-000000000014",
  },
  escalations: {
    e1: "50000000-0000-4000-8000-000000000001",
    e2: "50000000-0000-4000-8000-000000000002",
  },
  settings: "60000000-0000-4000-8000-000000000001",
};

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(17, 0, 0, 0);
  return d;
}

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export const DEFAULT_ESCALATION_RULES: EscalationRule[] = [
  {
    level: 1,
    label: "Level 1: Assignee",
    targetRole: "Task Assignee",
    triggerDescription:
      "Task is approaching deadline or 1 day overdue. Direct Slack ping to the assigned owner with a task link.",
    channelNote: "Direct DM / #engineering-updates",
  },
  {
    level: 2,
    label: "Level 2: Team Lead / Manager",
    targetRole: "Team Lead / Direct Manager",
    triggerDescription:
      "Task is blocked or more than 48 hours overdue with no status update. Escalated to the assignee's manager.",
    channelNote: "#eng-leads",
  },
  {
    level: 3,
    label: "Level 3: HR / Executive",
    targetRole: "HR / People Operations",
    triggerDescription:
      "Critical blocker or repeated SLA breach requiring cross-functional intervention or resource reallocation.",
    channelNote: "#ops-escalations",
  },
];

async function seed() {
  console.log("Seeding DialIn database...");

  // 1. Team Members (insert top of hierarchy first so FK managerId resolves cleanly)
  await db
    .insert(teamMembers)
    .values([
      {
        id: IDS.team.hr,
        name: "Elena Vance",
        role: "HR & People Ops",
        email: "elena.vance@dialin.dev",
        phone: "+1 (415) 555-0140",
        slackHandle: "@elena.hr",
        managerId: null,
        avatarUrl: null,
      },
      {
        id: IDS.team.lead,
        name: "Marcus Chen",
        role: "Team Lead",
        email: "marcus.chen@dialin.dev",
        phone: "+1 (415) 555-0141",
        slackHandle: "@mchen",
        managerId: IDS.team.hr,
        avatarUrl: null,
      },
      {
        id: IDS.team.eng1,
        name: "Priya Nair",
        role: "Senior Backend Engineer",
        email: "priya.nair@dialin.dev",
        phone: "+1 (415) 555-0142",
        slackHandle: "@priya",
        managerId: IDS.team.lead,
        avatarUrl: null,
      },
      {
        id: IDS.team.eng2,
        name: "Devon Brooks",
        role: "Full-Stack Engineer",
        email: "devon.brooks@dialin.dev",
        phone: "+1 (415) 555-0143",
        slackHandle: "@dbrooks",
        managerId: IDS.team.lead,
        avatarUrl: null,
      },
      {
        id: IDS.team.designer,
        name: "Hannah Lindqvist",
        role: "Product Designer",
        email: "hannah.lindqvist@dialin.dev",
        phone: "+1 (415) 555-0144",
        slackHandle: "@hlindqvist",
        managerId: IDS.team.lead,
        avatarUrl: null,
      },
    ])
    .onConflictDoNothing();

  // 2. Projects
  await db
    .insert(projects)
    .values([
      {
        id: IDS.projects.relay,
        name: "Voice Relay Core",
        description:
          "Twilio Conversation Relay WebSocket bridge, tool-calling dispatcher, and low-latency audio session handling.",
        status: "ACTIVE",
        ownerId: IDS.team.lead,
        targetDate: daysFromNow(18),
        createdAt: hoursAgo(240),
        updatedAt: hoursAgo(3),
      },
      {
        id: IDS.projects.billing,
        name: "Usage Billing & Metering",
        description:
          "Per-minute voice metering, Stripe metered subscription sync, and invoice webhook reconciliation.",
        status: "AT_RISK",
        ownerId: IDS.team.eng1,
        targetDate: daysFromNow(9),
        createdAt: hoursAgo(310),
        updatedAt: hoursAgo(5),
      },
      {
        id: IDS.projects.portal,
        name: "Enterprise Admin Portal",
        description:
          "Role-based access controls, audit log exports, SSO configuration, and escalation policy editor.",
        status: "ACTIVE",
        ownerId: IDS.team.designer,
        targetDate: daysFromNow(30),
        createdAt: hoursAgo(180),
        updatedAt: hoursAgo(12),
      },
    ])
    .onConflictDoNothing();

  // 3. Call Logs (3 realistic multi-turn Twilio transcripts)
  await db
    .insert(callLogs)
    .values([
      {
        id: IDS.calls.c1,
        callerPhone: "+1 (415) 555-0141",
        durationSeconds: 118,
        summary:
          "Marcus Chen called in for a morning status check, reviewed overdue billing tasks, and logged an urgent task for Priya to fix webhook signature verification.",
        transcript: [
          "Agent: DialIn Project Hotline. How can I help you today?",
          "Caller: Hey, it's Marcus. Give me a quick rundown of anything overdue right now.",
          "Agent: You currently have 4 overdue tasks across 3 active projects. Two are assigned to Priya Nair on Usage Billing & Metering, one to Devon Brooks on Voice Relay Core, and one to Hannah Lindqvist on Enterprise Admin Portal.",
          "Caller: Got it. Create an urgent task under Usage Billing for Priya to patch the Stripe webhook signature retry timeout. Make it due tomorrow.",
          "Agent: Done. I created 'Patch Stripe webhook signature retry timeout' assigned to Priya Nair with Urgent priority, due tomorrow.",
          "Caller: Also ping Priya on Slack at Level 1 about the metered usage reconciliation job that's overdue.",
          "Agent: Sent a Level 1 Slack alert to @priya with a direct link to the reconciliation task. Anything else?",
          "Caller: That's all, thanks.",
          "Agent: Have a productive day, Marcus. Goodbye.",
        ].join("\n"),
        actionsTaken: [
          {
            tool: "getSummary",
            summary: "Fetched workspace KPI snapshot and overdue task breakdown",
            params: {},
            result: { overdueCount: 4, activeProjects: 3 },
            timestamp: hoursAgo(6).toISOString(),
          },
          {
            tool: "createTask",
            summary:
              "Created urgent task 'Patch Stripe webhook signature retry timeout' for Priya Nair",
            params: {
              projectId: IDS.projects.billing,
              assigneeId: IDS.team.eng1,
              priority: "URGENT",
              source: "VOICE",
            },
            taskId: IDS.tasks.t6,
            timestamp: hoursAgo(6).toISOString(),
          },
          {
            tool: "sendSlackAlert",
            summary: "Sent Level 1 Slack escalation to @priya for overdue billing job",
            params: { taskId: IDS.tasks.t5, level: 1 },
            taskId: IDS.tasks.t5,
            escalationId: IDS.escalations.e1,
            timestamp: hoursAgo(6).toISOString(),
          },
        ],
        createdAt: hoursAgo(6),
      },
      {
        id: IDS.calls.c2,
        callerPhone: "+1 (415) 555-0143",
        durationSeconds: 74,
        summary:
          "Devon Brooks called from transit to log a voice task for adding Twilio barge-in interruption handling on the WebSocket relay.",
        transcript: [
          "Agent: DialIn Project Hotline. What would you like to update?",
          "Caller: Hi, this is Devon. Add a high-priority task to Voice Relay Core assigned to me: handle Twilio barge-in interruption events cleanly in the audio buffer.",
          "Agent: Sure thing. When should that be due?",
          "Caller: Set it for four days from now.",
          "Agent: Logged 'Handle Twilio barge-in interruption events in audio buffer' under Voice Relay Core, assigned to Devon Brooks, High priority. Anything else?",
          "Caller: Nope, that's it.",
        ].join("\n"),
        actionsTaken: [
          {
            tool: "createTask",
            summary:
              "Created high-priority task 'Handle Twilio barge-in interruption events in audio buffer'",
            params: {
              projectId: IDS.projects.relay,
              assigneeId: IDS.team.eng2,
              priority: "HIGH",
              source: "VOICE",
            },
            taskId: IDS.tasks.t2,
            timestamp: hoursAgo(18).toISOString(),
          },
        ],
        createdAt: hoursAgo(18),
      },
      {
        id: IDS.calls.c3,
        callerPhone: "+1 (415) 555-0144",
        durationSeconds: 92,
        summary:
          "Hannah Lindqvist called to log an accessibility audit task for the Enterprise Admin Portal and check project completion progress.",
        transcript: [
          "Agent: DialIn Project Hotline. How can I assist?",
          "Caller: Hey, it's Hannah. How is Enterprise Admin Portal looking on completion?",
          "Agent: Enterprise Admin Portal is currently at 25 percent completion with 3 open tasks and 1 overdue task.",
          "Caller: Okay, add a medium-priority task for me on Enterprise Admin Portal to review keyboard focus traps in the SSO setup modal, due next week.",
          "Agent: Created 'Review keyboard focus traps in SSO setup modal' assigned to Hannah Lindqvist with Medium priority. Anything else I can help with?",
          "Caller: All set, thanks!",
        ].join("\n"),
        actionsTaken: [
          {
            tool: "getProjectSummary",
            summary: "Checked progress metrics for Enterprise Admin Portal",
            params: { projectId: IDS.projects.portal },
            result: { completionRate: 25, openTasks: 3 },
            timestamp: hoursAgo(30).toISOString(),
          },
          {
            tool: "createTask",
            summary:
              "Created task 'Review keyboard focus traps in SSO setup modal' for Hannah Lindqvist",
            params: {
              projectId: IDS.projects.portal,
              assigneeId: IDS.team.designer,
              priority: "MEDIUM",
              source: "VOICE",
            },
            taskId: IDS.tasks.t12,
            timestamp: hoursAgo(30).toISOString(),
          },
        ],
        createdAt: hoursAgo(30),
      },
    ])
    .onConflictDoNothing();

  // 4. Tasks (14 tasks across all statuses, 4 overdue, 3 VOICE linked to callLogs)
  await db
    .insert(tasks)
    .values([
      // Project 1: Voice Relay Core (5 tasks)
      {
        id: IDS.tasks.t1,
        title: "Implement WebSocket heartbeat & reconnect backoff",
        description:
          "Ensure the Twilio Conversation Relay bridge sends periodic ping frames and recovers cleanly on transient network drops.",
        status: "DONE",
        priority: "HIGH",
        dueDate: daysFromNow(-5),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.relay,
        assigneeId: IDS.team.eng2,
        createdAt: hoursAgo(200),
        updatedAt: hoursAgo(72),
      },
      {
        id: IDS.tasks.t2,
        title: "Handle Twilio barge-in interruption events in audio buffer",
        description:
          "Flush queued TTS chunks immediately when Conversation Relay emits an interrupt event from caller speech.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        dueDate: daysFromNow(4),
        source: "VOICE",
        callLogId: IDS.calls.c2,
        projectId: IDS.projects.relay,
        assigneeId: IDS.team.eng2,
        createdAt: hoursAgo(18),
        updatedAt: hoursAgo(10),
      },
      {
        id: IDS.tasks.t3,
        title: "Benchmark end-to-end tool call latency under 650ms",
        description:
          "Profile REST API round-trip times for /api/summary and /api/tasks when invoked from the voice relay server.",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        dueDate: daysFromNow(-2), // OVERDUE #1
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.relay,
        assigneeId: IDS.team.eng2,
        createdAt: hoursAgo(140),
        updatedAt: hoursAgo(24),
      },
      {
        id: IDS.tasks.t4,
        title: "Write TwiML webhook signature validation middleware",
        description:
          "Verify X-Twilio-Signature headers on incoming call webhook requests before upgrading to WebSocket.",
        status: "TODO",
        priority: "HIGH",
        dueDate: daysFromNow(6),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.relay,
        assigneeId: IDS.team.lead,
        createdAt: hoursAgo(90),
        updatedAt: hoursAgo(90),
      },
      {
        id: IDS.tasks.t14,
        title: "Document voice tool JSON schemas for agent prompt",
        description:
          "Publish exact request/response schemas for createTask, getSummary, and sendSlackAlert.",
        status: "DONE",
        priority: "LOW",
        dueDate: daysFromNow(-7),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.relay,
        assigneeId: IDS.team.lead,
        createdAt: hoursAgo(220),
        updatedAt: hoursAgo(120),
      },

      // Project 2: Usage Billing & Metering (5 tasks)
      {
        id: IDS.tasks.t5,
        title: "Reconcile daily voice minute aggregation job",
        description:
          "Fix mismatch between Twilio call duration records and Stripe metered usage events for calls crossing midnight UTC.",
        status: "BLOCKED",
        priority: "URGENT",
        dueDate: daysFromNow(-3), // OVERDUE #2
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.billing,
        assigneeId: IDS.team.eng1,
        createdAt: hoursAgo(170),
        updatedAt: hoursAgo(6),
      },
      {
        id: IDS.tasks.t6,
        title: "Patch Stripe webhook signature retry timeout",
        description:
          "Increase idempotency lock window and handle out-of-order invoice.finalized webhook deliveries.",
        status: "TODO",
        priority: "URGENT",
        dueDate: daysFromNow(1),
        source: "VOICE",
        callLogId: IDS.calls.c1,
        projectId: IDS.projects.billing,
        assigneeId: IDS.team.eng1,
        createdAt: hoursAgo(6),
        updatedAt: hoursAgo(6),
      },
      {
        id: IDS.tasks.t7,
        title: "Backfill missing usage ledger rows for staging tenants",
        description:
          "Run idempotent backfill script to populate call_minutes ledger entries for October test runs.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        dueDate: daysFromNow(-1), // OVERDUE #3
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.billing,
        assigneeId: IDS.team.eng1,
        createdAt: hoursAgo(120),
        updatedAt: hoursAgo(15),
      },
      {
        id: IDS.tasks.t8,
        title: "Add CSV export for monthly call usage breakdown",
        description:
          "Allow finance admins to download per-caller duration and cost breakdowns.",
        status: "TODO",
        priority: "LOW",
        dueDate: daysFromNow(10),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.billing,
        assigneeId: IDS.team.eng2,
        createdAt: hoursAgo(60),
        updatedAt: hoursAgo(60),
      },
      {
        id: IDS.tasks.t9,
        title: "Configure Stripe test clock for prorated plan upgrades",
        description:
          "Verify automated test suite covers mid-cycle tier upgrades and metered overage invoicing.",
        status: "DONE",
        priority: "MEDIUM",
        dueDate: daysFromNow(-8),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.billing,
        assigneeId: IDS.team.eng1,
        createdAt: hoursAgo(260),
        updatedAt: hoursAgo(150),
      },

      // Project 3: Enterprise Admin Portal (4 tasks)
      {
        id: IDS.tasks.t10,
        title: "Design escalation policy ladder editor UI",
        description:
          "Create crisp 3-level escalation configuration layout with clear role mapping and webhook test feedback.",
        status: "DONE",
        priority: "MEDIUM",
        dueDate: daysFromNow(-4),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.portal,
        assigneeId: IDS.team.designer,
        createdAt: hoursAgo(160),
        updatedAt: hoursAgo(48),
      },
      {
        id: IDS.tasks.t11,
        title: "Finalize SAML SSO metadata upload empty & error states",
        description:
          "Deliver Figma specs and copy for expired IdP certificates and malformed XML uploads.",
        status: "BLOCKED",
        priority: "HIGH",
        dueDate: daysFromNow(-2), // OVERDUE #4
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.portal,
        assigneeId: IDS.team.designer,
        createdAt: hoursAgo(130),
        updatedAt: hoursAgo(20),
      },
      {
        id: IDS.tasks.t12,
        title: "Review keyboard focus traps in SSO setup modal",
        description:
          "Audit tab order, Escape key dismissal, and screen-reader announcements across modal dialogs.",
        status: "TODO",
        priority: "MEDIUM",
        dueDate: daysFromNow(7),
        source: "VOICE",
        callLogId: IDS.calls.c3,
        projectId: IDS.projects.portal,
        assigneeId: IDS.team.designer,
        createdAt: hoursAgo(30),
        updatedAt: hoursAgo(30),
      },
      {
        id: IDS.tasks.t13,
        title: "Audit RBAC permissions matrix with HR & Security",
        description:
          "Confirm HR escalation recipients have read-only audit access without mutating engineering sprint settings.",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        dueDate: daysFromNow(12),
        source: "WEB",
        callLogId: null,
        projectId: IDS.projects.portal,
        assigneeId: IDS.team.hr,
        createdAt: hoursAgo(50),
        updatedAt: hoursAgo(12),
      },
    ])
    .onConflictDoNothing();

  // 5. Escalations (2 sample Slack alerts)
  await db
    .insert(escalations)
    .values([
      {
        id: IDS.escalations.e1,
        taskId: IDS.tasks.t5,
        recipientId: IDS.team.eng1,
        level: 1,
        message:
          "Level 1 Reminder: 'Reconcile daily voice minute aggregation job' is 3 days overdue and marked BLOCKED. Please post an ETA or unblock dependency.",
        slackResponse: "ok (200)",
        status: "SENT",
        createdAt: hoursAgo(6),
      },
      {
        id: IDS.escalations.e2,
        taskId: IDS.tasks.t11,
        recipientId: IDS.team.lead,
        level: 2,
        message:
          "Level 2 Escalation to Team Lead: 'Finalize SAML SSO metadata upload empty & error states' is 2 days overdue and blocked awaiting security review.",
        slackResponse: "ok (200)",
        status: "SENT",
        createdAt: hoursAgo(14),
      },
    ])
    .onConflictDoNothing();

  // 6. Default App Settings
  await db
    .insert(appSettings)
    .values({
      id: IDS.settings,
      twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER ?? "+1 (415) 555-0192",
      escalationRules: DEFAULT_ESCALATION_RULES,
      updatedAt: new Date(),
    })
    .onConflictDoNothing();

  console.log("Seed complete.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
