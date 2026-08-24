"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { WorkspaceHeader } from "../../../../components/workspace/workspace-header";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { toast } from "sonner";
import {
  api,
  ApiError,
  type Pledge,
  type ProjectMessage,
  type ProjectTask,
  type Workspace,
} from "../../../../lib/api";
import { formatDate, titleCase } from "../../../../lib/format";

export default function ProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [pledges, setPledges] = useState<Pledge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get<Workspace>(`/api/projects/${params.id}/workspace`),
      api.get<Pledge[]>(`/api/funding/projects/${params.id}/pledges`),
    ])
      .then(([ws, pl]) => {
        setWorkspace(ws);
        setPledges(pl);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load project workspace"),
      )
      .finally(() => setLoading(false));
  }

  useEffect(load, [params.id]);

  async function sendMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const posted = await api.post<ProjectMessage>(`/api/projects/${params.id}/messages`, {
        body: message,
      });
      setWorkspace((prev) => (prev ? { ...prev, messages: [...prev.messages, posted] } : prev));
      setMessage("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  async function toggleTaskDone(task: ProjectTask) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    try {
      const updated = await api.patch<ProjectTask>(
        `/api/projects/${params.id}/tasks/${task.id}`,
        { status: nextStatus },
      );
      setWorkspace((prev) =>
        prev
          ? { ...prev, tasks: prev.tasks.map((t) => (t.id === task.id ? updated : t)) }
          : prev,
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update task");
    }
  }

  if (loading) {
    return (
      <>
        <WorkspaceHeader />
        <main className="p-6 text-sm text-muted-foreground">Loading…</main>
      </>
    );
  }
  if (error || !workspace) {
    return (
      <>
        <WorkspaceHeader />
        <main className="p-6 text-sm text-red-600">{error ?? "Project not found"}</main>
      </>
    );
  }

  const { project, tasks, messages } = workspace;
  const totalPledged = pledges.reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <WorkspaceHeader />
      <main className="flex flex-1 flex-col gap-8 bg-background p-6">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{titleCase(project.stage)}</Badge>
            {project.deployment_verified && <Badge>Deployment Verified</Badge>}
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{project.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {project.institution} · Led by {project.faculty_lead} · Team:{" "}
            {project.student_team.join(", ")}
          </p>
        </div>

        <section>
          <h2 className="font-medium">Milestones</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {project.milestones.map((m) => (
              <Card key={m.id} className="rounded-sm border-border p-4 shadow-none">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{m.name}</span>
                  <Badge variant={m.verified ? "default" : "outline"}>
                    {m.verified ? "Verified" : "Pending"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {m.tranche_percent}% tranche
                </p>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-medium">Funding</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            ₹{totalPledged.toLocaleString("en-IN")} pledged across {pledges.length}{" "}
            {pledges.length === 1 ? "pledge" : "pledges"}
          </p>
          {pledges.length > 0 && (
            <div className="mt-3 space-y-2">
              {pledges.map((p) => (
                <Card
                  key={p.id}
                  className="flex items-center justify-between rounded-sm border-border p-3 shadow-none text-sm"
                >
                  <span>{p.pledger_name}</span>
                  <span className="text-muted-foreground">
                    ₹{p.amount.toLocaleString("en-IN")} · {titleCase(p.status)}
                  </span>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-medium">Tasks</h2>
          <div className="mt-3 space-y-2">
            {tasks.length === 0 && (
              <p className="text-sm text-muted-foreground">No tasks yet.</p>
            )}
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
                    <span className="ml-2 text-xs text-muted-foreground">
                      · {task.assignee}
                    </span>
                  )}
                </div>
                <Button size="sm" variant="ghost" onClick={() => toggleTaskDone(task)}>
                  {task.status === "done" ? "Reopen" : "Mark done"}
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-medium">Discussion</h2>
          <div className="mt-3 space-y-3">
            {messages.length === 0 && (
              <p className="text-sm text-muted-foreground">No messages yet.</p>
            )}
            {messages.map((m) => (
              <div key={m.id} className="rounded-sm border border-border p-3 text-sm">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{m.sender_name}</span>
                  <span>{formatDate(m.created_at)}</span>
                </div>
                <p className="mt-1">{m.body}</p>
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="mt-3 flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Post an update…"
              disabled={sending}
            />
            <Button type="submit" disabled={sending} className="rounded-sm">
              Send
            </Button>
          </form>
        </section>
      </main>
    </>
  );
}
