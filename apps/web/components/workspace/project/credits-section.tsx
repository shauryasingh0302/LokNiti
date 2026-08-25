"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import { ApiError, createCreditMapping, type CreditMapping } from "../../../lib/api";
import { titleCase } from "../../../lib/format";

const MANAGE_ROLES = new Set(["faculty", "admin"]);

const emptyForm = {
  student_name: "",
  student_identifier: "",
  credits: "4",
  learning_hours: "60",
  nep_level: "6",
};

export function CreditsSection({
  projectId,
  credits,
  role,
  onCreated,
}: {
  projectId: string;
  credits: CreditMapping[];
  role: string | undefined;
  onCreated: (credit: CreditMapping) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const canManage = role && MANAGE_ROLES.has(role);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreating(true);
    try {
      const credit = await createCreditMapping(projectId, {
        student_name: form.student_name.trim(),
        student_identifier: form.student_identifier.trim() || undefined,
        credits: Number(form.credits),
        learning_hours: Number(form.learning_hours),
        nep_level: form.nep_level.trim() || undefined,
      });
      onCreated(credit);
      setForm(emptyForm);
      toast.success("Credit mapping recorded");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to record credit mapping");
    } finally {
      setCreating(false);
    }
  }

  return (
    <section>
      <h2 className="font-medium">NEP Academic Credits</h2>
      <div className="mt-3 space-y-2">
        {credits.length === 0 && (
          <p className="text-sm text-muted-foreground">No credit mappings yet.</p>
        )}
        {credits.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border p-3 text-sm"
          >
            <div>
              <span className="font-medium">{c.student_name}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {c.credits} credits · {c.learning_hours}h · NEP L{c.nep_level}
              </span>
            </div>
            <Badge variant="outline">{titleCase(c.abc_status)}</Badge>
          </div>
        ))}
      </div>
      {canManage && (
        <form onSubmit={handleCreate} className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Input
            placeholder="Student name"
            value={form.student_name}
            onChange={(e) => setForm((p) => ({ ...p, student_name: e.target.value }))}
            required
            disabled={creating}
            className="col-span-2"
          />
          <Input
            placeholder="Credits"
            type="number"
            min={1}
            max={40}
            value={form.credits}
            onChange={(e) => setForm((p) => ({ ...p, credits: e.target.value }))}
            required
            disabled={creating}
          />
          <Input
            placeholder="Learning hours"
            type="number"
            min={15}
            max={1600}
            value={form.learning_hours}
            onChange={(e) => setForm((p) => ({ ...p, learning_hours: e.target.value }))}
            required
            disabled={creating}
          />
          <Button type="submit" disabled={creating} className="col-span-2 rounded-sm md:col-span-4">
            {creating ? "Saving…" : "Add credit mapping"}
          </Button>
        </form>
      )}
    </section>
  );
}
