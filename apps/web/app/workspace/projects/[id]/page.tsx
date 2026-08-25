"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { authClient } from "@repo/auth";
import { StageControl } from "../../../../components/workspace/project/stage-control";
import { MilestonesSection } from "../../../../components/workspace/project/milestones-section";
import { TasksSection } from "../../../../components/workspace/project/tasks-section";
import { CreditsSection } from "../../../../components/workspace/project/credits-section";
import { PriorArtSection } from "../../../../components/workspace/project/prior-art-section";
import { FundingSection } from "../../../../components/workspace/project/funding-section";
import { SchemeMatchesSection } from "../../../../components/workspace/project/scheme-matches-section";
import { DeploymentSection } from "../../../../components/workspace/project/deployment-section";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import {
  ApiError,
  getProjectWorkspace,
  postProjectMessage,
  type ProjectMessage,
  type Workspace,
} from "../../../../lib/api";
import { formatDate, titleCase } from "../../../../lib/format";

export default function ProjectWorkspacePage() {
  const params = useParams<{ id: string }>();
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getProjectWorkspace(params.id)
      .then((ws) => {
        if (!cancelled) setWorkspace(ws);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load project workspace");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  async function sendMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const posted = await postProjectMessage(params.id, message);
      setWorkspace((prev) => (prev ? { ...prev, messages: [...prev.messages, posted] } : prev));
      setMessage("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-background">
        <Spinner className="size-6 text-muted-foreground" />
      </main>
    );
  }
  if (error || !workspace) {
    return (
      <main className="p-6 text-sm text-red-600">{error ?? "Project not found"}</main>
    );
  }

  const { project, tasks, credits, messages, prior_art_searches } = workspace;

  return (
    <main className="flex flex-1 flex-col gap-8 bg-background p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{titleCase(project.stage)}</Badge>
            {project.deployment_verified && <Badge>Deployment Verified</Badge>}
            <StageControl
              project={project}
              role={role}
              onUpdated={(p) => setWorkspace((prev) => (prev ? { ...prev, project: p } : prev))}
            />
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{project.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {project.institution} · Led by {project.faculty_lead} · Team:{" "}
            {project.student_team.join(", ")}
          </p>
        </div>

        <MilestonesSection
          projectId={project.id}
          milestones={project.milestones}
          role={role}
          onUpdated={(p) => setWorkspace((prev) => (prev ? { ...prev, project: p } : prev))}
        />

        <FundingSection projectId={project.id} milestones={project.milestones} role={role} />

        <SchemeMatchesSection projectId={project.id} role={role} />

        <TasksSection
          projectId={project.id}
          tasks={tasks}
          role={role}
          onCreated={(task) =>
            setWorkspace((prev) => (prev ? { ...prev, tasks: [...prev.tasks, task] } : prev))
          }
          onUpdated={(task) =>
            setWorkspace((prev) =>
              prev
                ? { ...prev, tasks: prev.tasks.map((t) => (t.id === task.id ? task : t)) }
                : prev,
            )
          }
        />

        <CreditsSection
          projectId={project.id}
          credits={credits}
          role={role}
          onCreated={(credit) =>
            setWorkspace((prev) => (prev ? { ...prev, credits: [...prev.credits, credit] } : prev))
          }
        />

        <PriorArtSection projectId={project.id} role={role} initialSearches={prior_art_searches} />

        <DeploymentSection
          project={project}
          role={role}
          onVerified={(p) => setWorkspace((prev) => (prev ? { ...prev, project: p } : prev))}
        />

        <section>
          <h2 className="font-medium">Discussion</h2>
          <div className="mt-3 space-y-3">
            {messages.length === 0 && (
              <Empty className="p-4 md:p-6">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <MessageSquare />
                  </EmptyMedia>
                  <EmptyTitle>No messages yet</EmptyTitle>
                  <EmptyDescription>Post the first update to start the discussion.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {messages.map((m: ProjectMessage) => (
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
  );
}
