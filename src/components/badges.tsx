import { Mic } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus, EscalationStatus } from "@/db/schema";

const STATUS_STYLES: Record<
  TaskStatus,
  { label: string; variant: BadgeProps["variant"]; dot: string }
> = {
  TODO: { label: "To Do", variant: "secondary", dot: "bg-slate-400" },
  IN_PROGRESS: { label: "In Progress", variant: "warning", dot: "bg-amber-500" },
  BLOCKED: { label: "Blocked", variant: "destructive", dot: "bg-rose-500" },
  DONE: { label: "Done", variant: "success", dot: "bg-emerald-500" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.TODO;
  return (
    <Badge variant={cfg.variant} className={cn("gap-1.5", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </Badge>
  );
}

const PRIORITY_STYLES: Record<
  TaskPriority,
  { label: string; variant: BadgeProps["variant"]; extra?: string }
> = {
  LOW: { label: "Low", variant: "outline", extra: "text-slate-500" },
  MEDIUM: { label: "Medium", variant: "outline", extra: "text-slate-700" },
  HIGH: { label: "High", variant: "warning", extra: "bg-amber-50/80" },
  URGENT: { label: "Urgent", variant: "destructive", extra: "font-semibold" },
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  const cfg = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.MEDIUM;
  return (
    <Badge variant={cfg.variant} className={cn(cfg.extra, className)}>
      {cfg.label}
    </Badge>
  );
}

const PROJECT_STATUS_STYLES: Record<
  string,
  { label: string; variant: BadgeProps["variant"] }
> = {
  ACTIVE: { label: "Active", variant: "success" },
  AT_RISK: { label: "At Risk", variant: "destructive" },
  ON_HOLD: { label: "On Hold", variant: "warning" },
  COMPLETED: { label: "Completed", variant: "secondary" },
};

export function ProjectStatusBadge({ status }: { status: string }) {
  const cfg = PROJECT_STATUS_STYLES[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

const ESCALATION_STATUS_STYLES: Record<
  EscalationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  SENT: { label: "Sent", variant: "success" },
  PENDING: { label: "Pending", variant: "warning" },
  FAILED: { label: "Failed", variant: "destructive" },
};

export function EscalationStatusBadge({ status }: { status: EscalationStatus }) {
  const cfg = ESCALATION_STATUS_STYLES[status] ?? ESCALATION_STATUS_STYLES.PENDING;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function VoiceSourceTag({ className }: { className?: string }) {
  return (
    <Badge
      variant="info"
      className={cn("gap-1 px-2 text-xs", className)}
      title="Created via Voice Hotline"
    >
      <Mic className="h-3 w-3" />
      Voice
    </Badge>
  );
}

export function OverdueTag() {
  return <Badge variant="destructive">Overdue</Badge>;
}
