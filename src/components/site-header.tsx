"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

function getBreadcrumbs(pathname: string): {
  parent?: { label: string; href: string };
  current: string;
} {
  if (pathname === "/") return { current: "Overview" };
  if (pathname === "/tasks") return { current: "Tasks" };
  if (pathname.startsWith("/tasks/"))
    return { parent: { label: "Tasks", href: "/tasks" }, current: "Task Detail" };
  if (pathname === "/projects") return { current: "Projects" };
  if (pathname.startsWith("/projects/"))
    return {
      parent: { label: "Projects", href: "/projects" },
      current: "Project Detail",
    };
  if (pathname === "/team") return { current: "Team Directory" };
  if (pathname === "/activity") return { current: "Activity Log" };
  if (pathname.startsWith("/activity/calls/"))
    return {
      parent: { label: "Activity Log", href: "/activity" },
      current: "Call Detail",
    };
  if (pathname === "/settings") return { current: "Settings" };
  return { current: "Workspace" };
}

export function SiteHeader({ onNewTask }: { onNewTask: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const crumbs = getBreadcrumbs(pathname);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/tasks?search=${encodeURIComponent(q)}`);
    } else {
      router.push("/tasks");
    }
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 transition-[width,height] ease-linear lg:px-6">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden sm:inline-flex">
              <BreadcrumbLink asChild>
                <Link href="/">DialIn</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:inline-flex" />
            {crumbs.parent ? (
              <>
                <BreadcrumbItem className="hidden sm:inline-flex">
                  <BreadcrumbLink asChild>
                    <Link href={crumbs.parent.href}>{crumbs.parent.label}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:inline-flex" />
              </>
            ) : null}
            <BreadcrumbItem>
              <BreadcrumbPage>{crumbs.current}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-2.5">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            className="h-8 w-56 bg-muted/40 pl-8 text-sm focus-visible:bg-white"
          />
        </form>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
        >
          <Link href="/settings" title="Voice Hotline Status">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Hotline Ready
          </Link>
        </Button>

        <Button type="button" size="sm" onClick={onNewTask}>
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </Button>
      </div>
    </header>
  );
}
