"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { History } from "lucide-react";
import { ApiError, auditTrail, type AuditEvent } from "../../../lib/api";
import { formatDate, titleCase } from "../../../lib/format";

const VIEW_ROLES = new Set(["government", "admin"]);

export default function AuditTrailPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entityType, setEntityType] = useState("");
  const [entityId, setEntityId] = useState("");

  useEffect(() => {
    if (isPending) return;
    if (!role || !VIEW_ROLES.has(role)) {
      router.push("/workspace");
    }
  }, [isPending, role, router]);

  function load() {
    setLoading(true);
    setError(null);
    auditTrail({ entity_type: entityType || undefined, entity_id: entityId || undefined })
      .then(setEvents)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load audit trail"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (role && VIEW_ROLES.has(role)) load();
  }, [role]);

  if (isPending || !role || !VIEW_ROLES.has(role)) return null;

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Audit Trail</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every recorded state change across challenges, projects, funding, and marketplace entities.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Entity type (e.g. funding_pledge)"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="max-w-xs"
          />
          <Input
            placeholder="Entity ID"
            value={entityId}
            onChange={(e) => setEntityId(e.target.value)}
            className="max-w-xs"
          />
          <Button variant="outline" className="rounded-sm" onClick={load}>
            Filter
          </Button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && events.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <History />
              </EmptyMedia>
              <EmptyTitle>No events found</EmptyTitle>
              <EmptyDescription>
                Try adjusting the entity type or ID filters, or check back once activity has occurred.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {!loading && !error && events.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Actor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="text-xs">{formatDate(event.created_at)}</TableCell>
                  <TableCell className="text-xs">
                    {titleCase(event.entity_type)}
                    <span className="ml-1 text-muted-foreground">{event.entity_id.slice(0, 8)}</span>
                  </TableCell>
                  <TableCell className="text-xs">{titleCase(event.event_type)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {event.actor_id ? event.actor_id.slice(0, 8) : "system"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
    </main>
  );
}
