import Link from "next/link";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  FolderKanban,
  ListTodo,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface DashboardStats {
  completionRate: number;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  overdueTasks: number;
  activeProjects: number;
}

export function SectionCards({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card className="bg-gradient-to-t from-zinc-50/80 to-white">
        <CardHeader className="relative pb-2">
          <CardDescription>Completion Rate</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
            {stats.completionRate}%
          </CardTitle>
          <div className="absolute right-5 top-4">
            <Badge variant="success" className="gap-1 rounded-lg text-xs">
              <CheckCircle2 className="size-3" />
              On track
            </Badge>
          </div>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 pt-2 text-sm">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            {stats.completedTasks} of {stats.totalTasks} tasks done
            <TrendingUp className="size-3.5 text-emerald-600" />
          </div>
          <div className="text-xs text-muted-foreground">
            Across all active workspace streams
          </div>
        </CardFooter>
      </Card>

      <Card className="bg-gradient-to-t from-zinc-50/80 to-white">
        <CardHeader className="relative pb-2">
          <CardDescription>Open Tasks</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
            {stats.openTasks}
          </CardTitle>
          <div className="absolute right-5 top-4">
            <Badge variant="outline" className="gap-1 rounded-lg text-xs">
              <ListTodo className="size-3" />
              Active
            </Badge>
          </div>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 pt-2 text-sm">
          <Link
            href="/tasks"
            className="line-clamp-1 font-medium text-foreground hover:text-[#2563EB] hover:underline"
          >
            View board &amp; table →
          </Link>
          <div className="text-xs text-muted-foreground">
            Includes web and voice-logged items
          </div>
        </CardFooter>
      </Card>

      <Card className="bg-gradient-to-t from-zinc-50/80 to-white">
        <CardHeader className="relative pb-2">
          <CardDescription>Overdue Tasks</CardDescription>
          <CardTitle
            className={`text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${
              stats.overdueTasks > 0 ? "text-rose-700" : "text-foreground"
            }`}
          >
            {stats.overdueTasks}
          </CardTitle>
          <div className="absolute right-5 top-4">
            <Badge
              variant={stats.overdueTasks > 0 ? "destructive" : "secondary"}
              className="gap-1 rounded-lg text-xs"
            >
              <AlertTriangle className="size-3" />
              {stats.overdueTasks > 0 ? "Needs action" : "Clear"}
            </Badge>
          </div>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 pt-2 text-sm">
          {stats.overdueTasks > 0 ? (
            <Link
              href="/tasks?overdue=true"
              className="line-clamp-1 font-medium text-rose-700 hover:underline"
            >
              Review overdue tasks →
            </Link>
          ) : (
            <div className="font-medium text-foreground">
              Zero SLA breaches
            </div>
          )}
          <div className="text-xs text-muted-foreground">
            Eligible for Level 1–3 Slack escalation
          </div>
        </CardFooter>
      </Card>

      <Card className="bg-gradient-to-t from-zinc-50/80 to-white">
        <CardHeader className="relative pb-2">
          <CardDescription>Active Projects</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
            {stats.activeProjects}
          </CardTitle>
          <div className="absolute right-5 top-4">
            <Badge variant="outline" className="gap-1 rounded-lg text-xs">
              <FolderKanban className="size-3" />
              Tracked
            </Badge>
          </div>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 pt-2 text-sm">
          <Link
            href="/projects"
            className="line-clamp-1 font-medium text-foreground hover:text-[#2563EB] hover:underline"
          >
            Inspect project health →
          </Link>
          <div className="text-xs text-muted-foreground">
            Synced with voice summary API
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
