import { eq } from "drizzle-orm";
import { db } from "../../db";
import { appSettings, type EscalationRule } from "../../db/schema";
import { getAppUrl, maskWebhookUrl } from "../utils";
import type { z } from "zod";
import type { updateSettingsSchema } from "../validators";

const DEFAULT_RULES: EscalationRule[] = [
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

export async function getSettings() {
  const rows = await db.select().from(appSettings).limit(1);
  const existing = rows[0];

  const envPhone = process.env.TWILIO_PHONE_NUMBER ?? "+1 (415) 555-0192";
  const webhookUrl = process.env.SLACK_WEBHOOK_URL?.trim() || null;
  const appUrl = getAppUrl();

  const twilioPhoneNumber = existing?.twilioPhoneNumber || envPhone;
  const escalationRules =
    existing?.escalationRules && existing.escalationRules.length === 3
      ? existing.escalationRules
      : DEFAULT_RULES;

  return {
    id: existing?.id ?? null,
    twilioPhoneNumber,
    twimlWebhookUrl: `${appUrl}/api/twilio/voice`,
    slackConfigured: Boolean(webhookUrl),
    slackWebhookMasked: maskWebhookUrl(webhookUrl),
    escalationRules,
    updatedAt: existing?.updatedAt ?? null,
  };
}

export async function updateSettings(
  input: z.infer<typeof updateSettingsSchema>
) {
  const rows = await db.select().from(appSettings).limit(1);
  const existing = rows[0];

  if (existing) {
    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (input.twilioPhoneNumber !== undefined) {
      updateData.twilioPhoneNumber = input.twilioPhoneNumber;
    }
    if (input.escalationRules !== undefined) {
      updateData.escalationRules = input.escalationRules;
    }

    await db
      .update(appSettings)
      .set(updateData)
      .where(eq(appSettings.id, existing.id));
  } else {
    await db.insert(appSettings).values({
      twilioPhoneNumber:
        input.twilioPhoneNumber ??
        process.env.TWILIO_PHONE_NUMBER ??
        "+1 (415) 555-0192",
      escalationRules: input.escalationRules ?? DEFAULT_RULES,
      updatedAt: new Date(),
    });
  }

  return getSettings();
}
