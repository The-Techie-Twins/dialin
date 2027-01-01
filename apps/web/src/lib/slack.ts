import type { EscalationStatus } from "../db/schema";
import { getAppUrl } from "./utils";

export interface SlackAlertPayload {
  taskId: string;
  taskTitle: string;
  taskPriority: string;
  taskStatus: string;
  projectName: string;
  recipientName: string;
  recipientSlackHandle: string;
  level: number;
  message: string;
}

export interface SlackDeliveryResult {
  status: EscalationStatus;
  slackResponse: string;
}

const LEVEL_LABELS: Record<number, string> = {
  1: "Level 1 — Assignee Reminder",
  2: "Level 2 — Team Lead Escalation",
  3: "Level 3 — HR / Executive Escalation",
};

export async function sendSlackAlert(
  payload: SlackAlertPayload
): Promise<SlackDeliveryResult> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL?.trim();
  const appUrl = getAppUrl();
  const taskUrl = `${appUrl}/tasks/${payload.taskId}`;
  const levelLabel = LEVEL_LABELS[payload.level] ?? `Level ${payload.level} Escalation`;

  const blocks = [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: `[DialIn] ${levelLabel}`,
        emoji: false,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Task:*\n<${taskUrl}|${payload.taskTitle}>`,
        },
        {
          type: "mrkdwn",
          text: `*Recipient:*\n${payload.recipientName} (${payload.recipientSlackHandle})`,
        },
        {
          type: "mrkdwn",
          text: `*Project:*\n${payload.projectName}`,
        },
        {
          type: "mrkdwn",
          text: `*Status / Priority:*\n${payload.taskStatus} · ${payload.taskPriority}`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Message:*\n${payload.message}`,
      },
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Open Task in DialIn",
            emoji: false,
          },
          url: taskUrl,
        },
      ],
    },
  ];

  const body = {
    text: `[DialIn] ${levelLabel}: ${payload.taskTitle} (${payload.recipientSlackHandle}) — ${taskUrl}`,
    blocks,
  };

  if (!webhookUrl) {
    console.info("[DialIn Slack] SLACK_WEBHOOK_URL is not configured. Alert logged locally:", {
      taskId: payload.taskId,
      level: payload.level,
      recipient: payload.recipientSlackHandle,
      taskUrl,
      message: payload.message,
    });
    return {
      status: "PENDING",
      slackResponse:
        "SLACK_WEBHOOK_URL not configured. Alert recorded with status PENDING.",
    };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        status: "FAILED",
        slackResponse: `HTTP ${res.status}: ${text.slice(0, 300)}`,
      };
    }

    return {
      status: "SENT",
      slackResponse: `${text.slice(0, 200) || "ok"} (${res.status})`,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Unknown network error";
    return {
      status: "FAILED",
      slackResponse: `Delivery error: ${errMsg}`,
    };
  }
}

export async function sendTestSlackAlert(): Promise<{
  ok: boolean;
  configured: boolean;
  status: EscalationStatus;
  detail: string;
}> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL?.trim();
  const appUrl = getAppUrl();

  if (!webhookUrl) {
    console.info("[DialIn Slack] Test alert requested, but SLACK_WEBHOOK_URL is not set.");
    return {
      ok: false,
      configured: false,
      status: "PENDING",
      detail:
        "SLACK_WEBHOOK_URL is not configured in environment variables. Add it to .env and restart the server to send live Slack alerts.",
    };
  }

  const body = {
    text: `[DialIn] Test Alert — Slack webhook integration is active (${appUrl}/settings).`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "[DialIn] Webhook Connectivity Test",
          emoji: false,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `Your DialIn workspace successfully connected to Slack. Escalation alerts will include direct deep links to <${appUrl}|DialIn>.`,
        },
      },
    ],
  };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        status: "FAILED",
        detail: `Slack returned HTTP ${res.status}: ${text.slice(0, 200)}`,
      };
    }
    return {
      ok: true,
      configured: true,
      status: "SENT",
      detail: `Test alert delivered to Slack (${res.status} ${text || "ok"}).`,
    };
  } catch (error) {
    return {
      ok: false,
      configured: true,
      status: "FAILED",
      detail: error instanceof Error ? error.message : "Network error contacting Slack.",
    };
  }
}
