"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import {
  ApiError,
  createProjectTask,
  updateTaskStatus,
  type ProjectTask,
} from "../../../lib/api";

const MANAGE_ROLES = new Set(["faculty", "student", "admin"]);

export function TasksSection({
  projectId,
  tasks,
  role,
  onCreated,
  onUpdated,
}: {
  projectId: string;
  tasks: ProjectTask[];
  role: string | undefined;
  onCreated: (task: ProjectTask) => void;
  onUpdated: (task: ProjectTask) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", assignee: "" });
  const canManage = role && MANAGE_ROLES.has(role);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setCreating(true);
    try {
      const task = await createProjectTask(projectId, {
        title: form.title.trim(),
        assignee: form.assignee.trim() || undefined,
      });
      onCreated(task);
      setForm({ title: "", assignee: "" });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create task");
    } finally {
      setCreating(false);
    }
  }

  async function toggleDone(task: ProjectTask) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    setTogglingId(task.id);
    try {
      const updated = await updateTaskStatus(projectId, task.id, nextStatus);
      onUpdated(updated);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update task");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <section>
      <h2 className="font-medium">Tasks</h2>
      <div className="mt-3 space-y-2">
        {tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks yet.</p>}
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between rounded-sm border border-border p-3 text-sm"
          >
            <div>
              <span className={task.status === "done" ? "line-through text-muted-foreground" : ""}>
                {task.title}
              </span>
              {task.assignee && (
                <span className="ml-2 text-xs text-muted-foreground">· {task.assignee}</span>
              )}
            </div>
            {canManage && (
              <Button
                size="sm"
                variant="ghost"
                disabled={togglingId === task.id}
                onClick={() => toggleDone(task)}
              >
                {task.status === "done" ? "Reopen" : "Mark done"}
              </Button>
            )}
          </div>
        ))}
      </div>
      {canManage && (
        <form onSubmit={handleCreate} className="mt-3 flex gap-2">
          <Input
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="New task title"
            disabled={creating}
          />
          <Input
            value={form.assignee}
            onChange={(e) => setForm((p) => ({ ...p, assignee: e.target.value }))}
            placeholder="Assignee (optional)"
            disabled={creating}
            className="max-w-[180px]"
          />
          <Button type="submit" disabled={creating} className="rounded-sm">
            Add
          </Button>
        </form>
      )}
    </section>
  );
}
