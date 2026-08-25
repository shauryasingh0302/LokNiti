"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { Rocket } from "lucide-react";
import { ApiError, listProjects, type Project } from "../../../lib/api";
import { formatDate, titleCase } from "../../../lib/format";

export default function ProjectsListPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listProjects()
      .then((data) => {
        if (!cancelled) setProjects(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Failed to load projects");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Academic and industry projects claimed against verified challenges.
          </p>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && projects.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Rocket />
              </EmptyMedia>
              <EmptyTitle>No projects yet</EmptyTitle>
              <EmptyDescription>
                Claim a verified challenge to start one.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        <div className="space-y-3">
          {projects.map((project) => (
            <Link key={project.id} href={`/workspace/projects/${project.id}`}>
              <Card className="rounded-sm border-border p-5 shadow-none transition hover:border-foreground/30">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{titleCase(project.stage)}</Badge>
                      {project.deployment_verified && <Badge>Deployment Verified</Badge>}
                    </div>
                    <h2 className="mt-1.5 font-medium">{project.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {project.institution} · Led by {project.faculty_lead}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <div>{project.student_team.length} student(s)</div>
                    <div className="mt-1">{formatDate(project.created_at)}</div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
    </main>
  );
}
