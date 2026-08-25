"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { Rocket } from "lucide-react";
import { toast } from "sonner";
import {
  ApiError,
  incubationPipeline,
  prepareIncubation,
  type IncubationPackage,
} from "../../../lib/api";
import { formatDate, titleCase } from "../../../lib/format";

const PREPARE_ROLES = new Set(["faculty", "admin"]);
const VIEW_ROLES = new Set(["faculty", "industry", "government", "admin"]);

const emptyForm = {
  project_id: "",
  venture_name: "",
  executive_summary: "",
  readiness_level: "5",
  intellectual_property_status: "",
  funding_required: "",
  target_incubator: "",
  submit: false,
};

export default function IncubationPage() {
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canPrepare = role && PREPARE_ROLES.has(role);
  const canView = role && VIEW_ROLES.has(role);

  const [packages, setPackages] = useState<IncubationPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    incubationPipeline()
      .then((data) => {
        if (!cancelled) setPackages(data);
      })
      .catch((err) => {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : "Failed to load pipeline";
          setError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canView]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const record = await prepareIncubation(form.project_id.trim(), {
        venture_name: form.venture_name.trim(),
        executive_summary: form.executive_summary.trim(),
        readiness_level: Number(form.readiness_level),
        intellectual_property_status: form.intellectual_property_status.trim(),
        funding_required: form.funding_required ? Number(form.funding_required) : undefined,
        target_incubator: form.target_incubator.trim() || undefined,
        submit: form.submit,
      });
      setPackages((prev) => {
        const others = prev.filter((p) => p.id !== record.id);
        return [record, ...others];
      });
      toast.success(form.submit ? "Incubation package submitted" : "Incubation package saved");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save incubation package");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Incubation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Prepare a project for startup incubation and track the pipeline.
          </p>
        </div>

        {canPrepare && (
          <form onSubmit={handleSubmit} className="max-w-xl space-y-2 rounded-sm border border-border p-4">
            <p className="text-sm font-medium">Prepare incubation package</p>
            <Input
              placeholder="Project ID"
              value={form.project_id}
              onChange={(e) => setForm((p) => ({ ...p, project_id: e.target.value }))}
              required
              disabled={saving}
            />
            <Input
              placeholder="Venture name"
              value={form.venture_name}
              onChange={(e) => setForm((p) => ({ ...p, venture_name: e.target.value }))}
              required
              disabled={saving}
            />
            <Textarea
              placeholder="Executive summary"
              value={form.executive_summary}
              onChange={(e) => setForm((p) => ({ ...p, executive_summary: e.target.value }))}
              rows={4}
              required
              disabled={saving}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Readiness level (1-9)"
                type="number"
                min={1}
                max={9}
                value={form.readiness_level}
                onChange={(e) => setForm((p) => ({ ...p, readiness_level: e.target.value }))}
                required
                disabled={saving}
              />
              <Input
                placeholder="Funding required (optional)"
                type="number"
                min={0}
                value={form.funding_required}
                onChange={(e) => setForm((p) => ({ ...p, funding_required: e.target.value }))}
                disabled={saving}
              />
            </div>
            <Input
              placeholder="IP status"
              value={form.intellectual_property_status}
              onChange={(e) =>
                setForm((p) => ({ ...p, intellectual_property_status: e.target.value }))
              }
              required
              disabled={saving}
            />
            <Input
              placeholder="Target incubator (optional)"
              value={form.target_incubator}
              onChange={(e) => setForm((p) => ({ ...p, target_incubator: e.target.value }))}
              disabled={saving}
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <Checkbox
                checked={form.submit}
                onCheckedChange={(checked) => setForm((p) => ({ ...p, submit: checked === true }))}
                disabled={saving}
              />
              Submit for review (unchecked saves as a draft)
            </label>
            <Button type="submit" disabled={saving} className="rounded-sm">
              {saving ? "Saving…" : "Save package"}
            </Button>
          </form>
        )}

        {canView && (
          <section>
            <h2 className="font-medium">Pipeline</h2>
            {loading && (
              <div className="flex items-center justify-center py-12">
                <Spinner className="size-5 text-muted-foreground" />
              </div>
            )}
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            {!loading && !error && packages.length === 0 && (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Rocket />
                  </EmptyMedia>
                  <EmptyTitle>No incubation packages yet</EmptyTitle>
                  <EmptyDescription>
                    {canPrepare
                      ? "Prepare a package above once a project is ready for incubation."
                      : "Incubation packages will appear here once faculty prepare them."}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {packages.map((pkg) => (
                <Card key={pkg.id} className="rounded-sm border-border p-4 shadow-none text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{pkg.venture_name}</span>
                    <Badge variant="outline">{titleCase(pkg.status)}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Readiness level {pkg.readiness_level} · {formatDate(pkg.created_at)}
                  </p>
                  <p className="mt-2 text-xs">{pkg.executive_summary}</p>
                </Card>
              ))}
            </div>
          </section>
        )}
    </main>
  );
}
