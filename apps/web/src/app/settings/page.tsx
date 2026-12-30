"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Check,
  Send,
  Save,
  AlertCircle,
  CheckCircle2,
  Phone,
  Bell,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { Skeleton } from "../../components/ui/skeleton";
import type { EscalationRule } from "../../db/schema";

interface SettingsData {
  id: string | null;
  twilioPhoneNumber: string;
  twimlWebhookUrl: string;
  slackConfigured: boolean;
  slackWebhookMasked: string | null;
  escalationRules: EscalationRule[];
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [twilioPhone, setTwilioPhone] = useState("");
  const [rules, setRules] = useState<EscalationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [testingSlack, setTestingSlack] = useState(false);
  const [slackTestResult, setSlackTestResult] = useState<{
    ok: boolean;
    detail: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/settings")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load settings");
        return json.data as SettingsData;
      })
      .then((data) => {
        if (!active) return;
        setSettings(data);
        setTwilioPhone(data.twilioPhoneNumber ?? "");
        setRules(data.escalationRules ?? []);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load settings"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleCopyWebhook() {
    if (!settings?.twimlWebhookUrl) return;
    try {
      await navigator.clipboard.writeText(settings.twimlWebhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaveSuccess(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          twilioPhoneNumber: twilioPhone.trim() || null,
          escalationRules: rules,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save settings");
      setSettings(json.data);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestSlack() {
    setTestingSlack(true);
    setSlackTestResult(null);
    try {
      const res = await fetch("/api/escalations/test", { method: "POST" });
      const json = await res.json();
      setSlackTestResult({
        ok: Boolean(json.ok),
        detail: json.detail || json.error || "Test completed.",
      });
    } catch (err) {
      setSlackTestResult({
        ok: false,
        detail: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setTestingSlack(false);
    }
  }

  function updateRule(
    index: number,
    field: keyof EscalationRule,
    value: string
  ) {
    setRules((prev) =>
      prev.map((rule, i) =>
        i === index ? { ...rule, [field]: value } : rule
      )
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveSettings} className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure your Twilio Voice Hotline number, Slack webhook alerts, and default 3-level escalation ladder.
        </p>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : null}

      {/* 1. Voice Hotline Config */}
      <Card>
        <CardHeader className="flex-row items-center gap-2.5 space-y-0 border-b border-border px-6 py-4">
          <Phone className="h-4 w-4 text-[#2563EB]" />
          <CardTitle>Voice Hotline Configuration</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="twilio-phone">Twilio Hotline Phone Number</Label>
              <Input
                id="twilio-phone"
                value={twilioPhone}
                onChange={(e) => setTwilioPhone(e.target.value)}
                placeholder="+1 (415) 555-0192"
                className="font-mono tabular-nums"
              />
              <p className="text-xs text-muted-foreground">
                Displayed in the Overview hotline banner. Defaults to{" "}
                <code className="font-mono">TWILIO_PHONE_NUMBER</code>.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="twiml-url">TwiML Webhook URL Reference</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="twiml-url"
                  readOnly
                  value={settings?.twimlWebhookUrl ?? ""}
                  className="bg-slate-50 font-mono text-[13px] text-slate-600"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyWebhook}
                  className="shrink-0"
                >
                  {copiedWebhook ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Point your external Twilio Conversation Relay server to this workspace&apos;s REST API.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Slack Integration */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-amber-600" />
            <CardTitle>Slack Integration</CardTitle>
          </div>
          <Badge
            variant={settings?.slackConfigured ? "success" : "warning"}
            className="gap-1.5"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings?.slackConfigured ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {settings?.slackConfigured ? "Configured" : "Not Configured"}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">
                Incoming Webhook URL (<code className="font-mono text-[13px]">SLACK_WEBHOOK_URL</code>)
              </p>
              <p className="mt-1 font-mono text-[13px] text-muted-foreground">
                {settings?.slackWebhookMasked ??
                  "Not set in environment. Escalations will be recorded as PENDING."}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleTestSlack}
              disabled={testingSlack}
              className="shrink-0"
            >
              <Send className="h-4 w-4 text-muted-foreground" />
              {testingSlack ? "Sending..." : "Send Test Alert"}
            </Button>
          </div>

          {slackTestResult ? (
            <div
              className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-[13px] ${
                slackTestResult.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {slackTestResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>{slackTestResult.detail}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 3. Default Escalation Rules */}
      <Card>
        <CardHeader className="flex-row items-center gap-2.5 space-y-0 border-b border-border px-6 py-4">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          <CardTitle>Default Escalation Rules</CardTitle>
        </CardHeader>

        <div className="divide-y divide-border">
          {rules.map((rule, idx) => (
            <div key={rule.level} className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="info" className="font-semibold">
                  Level {rule.level}
                </Badge>
                <Input
                  value={rule.channelNote}
                  onChange={(e) =>
                    updateRule(idx, "channelNote", e.target.value)
                  }
                  placeholder="Target Slack channel note"
                  className="h-8 w-64 font-mono text-xs text-slate-700"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Ladder Label</Label>
                  <Input
                    value={rule.label}
                    onChange={(e) => updateRule(idx, "label", e.target.value)}
                    className="font-medium"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Target Role</Label>
                  <Input
                    value={rule.targetRole}
                    onChange={(e) =>
                      updateRule(idx, "targetRole", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Trigger Policy Description</Label>
                <Textarea
                  rows={2}
                  value={rule.triggerDescription}
                  onChange={(e) =>
                    updateRule(idx, "triggerDescription", e.target.value)
                  }
                  className="min-h-[64px] text-sm text-slate-700"
                />
              </div>
            </div>
          ))}
        </div>

        <CardFooter className="justify-end gap-3 rounded-b-lg border-t border-border bg-slate-50/70 px-6 py-4">
          {saveSuccess ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <Check className="h-4 w-4" />
              Settings saved
            </span>
          ) : null}
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
