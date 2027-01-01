"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, AlertCircle } from "lucide-react";
import { Modal } from "../../components/modal";
import { UserAvatar } from "../../components/user-avatar";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Skeleton } from "../../components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

interface TeamMemberItem {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  slackHandle: string;
  managerId: string | null;
  manager: { id: string; name: string; role: string } | null;
  openTasks: number;
  overdueTasks: number;
}

const NONE = "__none__";

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMemberItem | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [slackHandle, setSlackHandle] = useState("");
  const [managerId, setManagerId] = useState(NONE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/team");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load team");
      setMembers(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load team");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  function openAddModal() {
    setEditing(null);
    setName("");
    setRole("Engineer");
    setEmail("");
    setPhone("");
    setSlackHandle("");
    setManagerId(NONE);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(member: TeamMemberItem) {
    setEditing(member);
    setName(member.name);
    setRole(member.role);
    setEmail(member.email);
    setPhone(member.phone);
    setSlackHandle(member.slackHandle);
    setManagerId(member.managerId ?? NONE);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        role: role.trim(),
        email: email.trim(),
        phone: phone.trim(),
        slackHandle: slackHandle.trim(),
        managerId: managerId === NONE ? null : managerId,
      };
      const url = editing ? `/api/team/${editing.id}` : "/api/team";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save member");
      setModalOpen(false);
      await loadMembers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Team Directory
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage team members, Slack handles, and manager reporting lines for automated escalation.
          </p>
        </div>
        <Button type="button" onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Member
        </Button>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : null}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : members.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-muted-foreground">
            No team members yet. Add your first team member to assign tasks.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Slack</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Open / Overdue</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar name={member.name} size="sm" />
                      <span className="font-medium text-foreground">
                        {member.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-700">
                    {member.role}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {member.email}
                  </TableCell>
                  <TableCell className="font-mono text-[13px] tabular-nums text-slate-600">
                    {member.phone}
                  </TableCell>
                  <TableCell className="font-mono text-[13px] text-slate-700">
                    {member.slackHandle}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {member.manager ? member.manager.name : "—"}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    <span className="font-medium text-foreground">
                      {member.openTasks} open
                    </span>
                    <span
                      className={`ml-1.5 ${
                        member.overdueTasks > 0
                          ? "font-medium text-rose-700"
                          : "text-muted-foreground"
                      }`}
                    >
                      · {member.overdueTasks} overdue
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(member)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Team Member" : "Add Team Member"}
        description="Configure contact details and manager hierarchy for Level 1–3 escalations."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="member-name">Full Name</Label>
              <Input
                id="member-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Nair"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="member-role">Role</Label>
              <Input
                id="member-role"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Team Lead, Engineer, HR..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="member-email">Email</Label>
              <Input
                id="member-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@dialin.dev"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="member-phone">Phone Number</Label>
              <Input
                id="member-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (415) 555-0142"
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="member-slack">Slack Handle</Label>
              <Input
                id="member-slack"
                required
                value={slackHandle}
                onChange={(e) => setSlackHandle(e.target.value)}
                placeholder="@priya"
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Manager (Escalation Target)</Label>
              <Select value={managerId} onValueChange={setManagerId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None (Top of hierarchy)</SelectItem>
                  {members
                    .filter((m) => m.id !== editing?.id)
                    .map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Add Member"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
