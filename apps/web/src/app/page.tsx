"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Phone,
  Copy,
  Check,
  ArrowUpRight,
  Mic,
  Bell,
  PhoneCall,
  CheckSquare,
  AlertCircle,
} from "lucide-react";
import { ProjectStatusBadge } from "../components/badges";
import { SectionCards, type DashboardStats } from "../components/section-cards";
import { UserAvatar } from "../components/user-avatar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Skeleton } from "../components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { formatRelativeTime } from "../lib/utils";

interface SummaryData {
  generatedAt: string;
  stats: DashboardStats;
  projects: {
    id: string;
    name: string;
    status: string;
    leadName: string;
    totalTasks: number;
    completedTasks: number;
    openTasks: number;
    overdueTasks: number;
    completionRate: number;
    targetDate: string | null;
  }[];
  recentActivity: {
    id: string;
    type: "TASK_VOICE" | "TASK_UPDATE" | "SLACK_ALERT" | "CALL";
    title: string;
    subtitle: string;
    href: string;
    badge?: string;
    timestamp: string;
  }[];
}

const EXAMPLE_PROMPTS = [
  "\"Give me a summary of overdue tasks.\"",
  "\"Create an urgent task for Priya on Usage Billing.\"",
  "\"Escalate the blocked billing job on Slack.\"",
];

export default function OverviewPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [hotlinePhone, setHotlinePhone] = useState<string>("+1 (415) 555-0192");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetch("/api/summary?includeActivity=true").then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load summary");
        return json as SummaryData;
      }),
      fetch("/api/settings")
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([summaryData, settingsRes]) => {
        if (!active) return;
        setSummary(summaryData);
        if (settingsRes?.data?.twilioPhoneNumber) {
          setHotlinePhone(settingsRes.data.twilioPhoneNumber);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load workspace data"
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

  async function handleCopyPhone() {
    try {
      await navigator.clipboard.writeText(hotlinePhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 w-full rounded-lg lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-rose-800">
        <CardContent className="p-6 text-sm">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" />
            Unable to load workspace overview
          </div>
          <p className="mt-1.5 text-sm text-rose-700">
            {error ||
              "Ensure PostgreSQL is running, DATABASE_URL is configured, and schema is pushed."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const { stats, projects, recentActivity } = summary;

  return (
    <div className="flex flex-col gap-6">
      {/* shadcn dashboard-01 SectionCards */}
      <SectionCards stats={stats} />

      {/* Voice Hotline Banner */}
      <Card>
        <CardContent className="px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Twilio Voice Hotline
                  </span>
                  <Badge variant="success" className="gap-1 py-0 text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Ready
                  </Badge>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                    {hotlinePhone}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPhone}
                    className="h-7 px-2.5 text-xs"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Try saying:
              </span>
              {EXAMPLE_PROMPTS.map((prompt) => (
                <span
                  key={prompt}
                  className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-[13px] text-foreground"
                >
                  {prompt}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Split: Projects Progress & Recent Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Projects Progress Table */}
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border px-6 py-4">
            <div>
              <CardTitle>Projects Progress</CardTitle>
              <CardDescription className="mt-1">
                Completion rates and overdue risk across active projects.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/projects">
                All projects
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>

          {projects.length === 0 ? (
            <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
              No projects yet. Create one from the Projects page.
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Project</TableHead>
                  <TableHead>Lead</TableHead>
                  <TableHead>Open / Overdue</TableHead>
                  <TableHead>Progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Link
                          href={`/projects/${project.id}`}
                          className="font-medium text-foreground hover:text-[#2563EB] hover:underline"
                        >
                          {project.name}
                        </Link>
                        <ProjectStatusBadge status={project.status} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <UserAvatar name={project.leadName} size="xs" />
                        <span className="text-foreground">{project.leadName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <span className="font-medium text-foreground">
                        {project.openTasks} open
                      </span>
                      {project.overdueTasks > 0 ? (
                        <span className="ml-1.5 font-medium text-rose-700">
                          · {project.overdueTasks} overdue
                        </span>
                      ) : (
                        <span className="ml-1.5 text-muted-foreground">
                          · 0 overdue
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Progress
                          value={project.completionRate}
                          className="w-24"
                        />
                        <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-foreground">
                          {project.completionRate}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* Recent Activity Feed */}
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border px-6 py-4">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription className="mt-1">
                Latest voice calls, tasks, and alerts.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/activity">
                View log
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>

          {recentActivity.length === 0 ? (
            <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
              No recent activity recorded.
            </CardContent>
          ) : (
            <ul className="divide-y divide-border">
              {recentActivity.map((item) => {
                const iconConfig =
                  item.type === "TASK_VOICE"
                    ? { Icon: Mic, cls: "border-blue-200/70 bg-blue-50 text-blue-700" }
                    : item.type === "SLACK_ALERT"
                      ? { Icon: Bell, cls: "border-amber-200/70 bg-amber-50 text-amber-700" }
                      : item.type === "CALL"
                        ? { Icon: PhoneCall, cls: "border-emerald-200/70 bg-emerald-50 text-emerald-700" }
                        : { Icon: CheckSquare, cls: "border-border bg-muted/50 text-muted-foreground" };
                const Icon = iconConfig.Icon;

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="flex items-start gap-3.5 px-6 py-3.5 transition-colors hover:bg-muted/40"
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${iconConfig.cls}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                            {formatRelativeTime(item.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {item.subtitle}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
