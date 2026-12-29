"use client";

import { useState } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { SiteHeader } from "./site-header";
import { NewTaskModal } from "./new-task-modal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  return (
    <SidebarProvider>
      <AppSidebar onNewTask={() => setNewTaskOpen(true)} />
      <SidebarInset>
        <SiteHeader onNewTask={() => setNewTaskOpen(true)} />
        <div className="flex flex-1 flex-col gap-6 p-5 lg:p-6">
          <div className="mx-auto w-full max-w-[1320px] flex-1">{children}</div>
        </div>
      </SidebarInset>

      <NewTaskModal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
      />
    </SidebarProvider>
  );
}
