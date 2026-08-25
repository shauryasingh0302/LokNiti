"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Card } from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Checkbox } from "@repo/ui/components/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  ApiError,
  createPledge,
  decidePaymentProof,
  decideTranche,
  listPledges,
  listTranches,
  requestTranche,
  submitPaymentProof,
  type Milestone,
  type Pledge,
  type Tranche,
} from "../../../lib/api";
import { titleCase } from "../../../lib/format";

const PLEDGE_ROLES = new Set(["industry", "admin"]);
const TRANCHE_REQUEST_ROLES = new Set(["faculty", "admin"]);
const TRANCHE_DECIDE_ROLES = new Set(["industry", "admin"]);
const PROOF_DECIDE_ROLES = new Set(["admin"]);

const emptyPledgeForm = { amount: "", pledger_name: "", pledger_email: "", create_payment_link: false };

export function FundingSection({
  projectId,
  milestones,
  role,
}: {
  projectId: string;
  milestones: Milestone[];
  role: string | undefined;
}) {
  const [pledges, setPledges] = useState<Pledge[]>([]);
  const [tranches, setTranches] = useState<Record<string, Tranche[]>>({});
  const [loading, setLoading] = useState(true);
  const [pledgeForm, setPledgeForm] = useState(emptyPledgeForm);
  const [creatingPledge, setCreatingPledge] = useState(false);

  const canPledge = role && PLEDGE_ROLES.has(role);
  const canRequestTranche = role && TRANCHE_REQUEST_ROLES.has(role);
  const canDecideTranche = role && TRANCHE_DECIDE_ROLES.has(role);
  const canDecideProof = role && PROOF_DECIDE_ROLES.has(role);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listPledges(projectId)
      .then(async (data) => {
        if (cancelled) return;
        setPledges(data);
        const entries = await Promise.all(
          data.map(async (p) => [p.id, await listTranches(p.id)] as const),
        );
        if (!cancelled) setTranches(Object.fromEntries(entries));
      })
      .catch((err) => {
        if (!cancelled) toast.error(err instanceof ApiError ? err.message : "Failed to load funding");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  async function handleCreatePledge(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreatingPledge(true);
    try {
      const pledge = await createPledge(projectId, {
        amount: Number(pledgeForm.amount),
        pledger_name: pledgeForm.pledger_name.trim(),
        pledger_email: pledgeForm.pledger_email.trim() || undefined,
        create_payment_link: pledgeForm.create_payment_link,
      });
      setPledges((prev) => [pledge, ...prev]);
      setTranches((prev) => ({ ...prev, [pledge.id]: [] }));
      setPledgeForm(emptyPledgeForm);
      toast.success("Pledge created");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create pledge");
    } finally {
      setCreatingPledge(false);
    }
  }

  function updatePledge(updated: Pledge) {
    setPledges((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function updateTranche(pledgeId: string, updated: Tranche) {
    setTranches((prev) => ({
      ...prev,
      [pledgeId]: (prev[pledgeId] ?? []).map((t) => (t.id === updated.id ? updated : t)),
    }));
  }

  const totalPledged = pledges.reduce((sum, p) => sum + p.amount, 0);

  return (
    <section>
      <h2 className="font-medium">Funding</h2>
      {loading ? (
        <p className="mt-1 text-sm text-muted-foreground">Loading…</p>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          ₹{totalPledged.toLocaleString("en-IN")} pledged across {pledges.length}{" "}
          {pledges.length === 1 ? "pledge" : "pledges"}
        </p>
      )}

      <div className="mt-3 space-y-3">
        {pledges.map((pledge) => (
          <PledgeCard
            key={pledge.id}
            pledge={pledge}
            tranches={tranches[pledge.id] ?? []}
            milestones={milestones}
            canDecideProof={!!canDecideProof}
            canRequestTranche={!!canRequestTranche}
            canDecideTranche={!!canDecideTranche}
            onPledgeUpdated={updatePledge}
            onTrancheCreated={(t) =>
              setTranches((prev) => ({ ...prev, [pledge.id]: [...(prev[pledge.id] ?? []), t] }))
            }
            onTrancheUpdated={(t) => updateTranche(pledge.id, t)}
          />
        ))}
      </div>

      {canPledge && (
        <form onSubmit={handleCreatePledge} className="mt-4 space-y-2 rounded-sm border border-border p-4">
          <p className="text-sm font-medium">Pledge funding</p>
          <div className="grid grid-cols-2 gap-2">
            <Input
              placeholder="Amount (INR)"
              type="number"
              min={1}
              value={pledgeForm.amount}
              onChange={(e) => setPledgeForm((p) => ({ ...p, amount: e.target.value }))}
              required
              disabled={creatingPledge}
            />
            <Input
              placeholder="Pledger name"
              value={pledgeForm.pledger_name}
              onChange={(e) => setPledgeForm((p) => ({ ...p, pledger_name: e.target.value }))}
              required
              disabled={creatingPledge}
            />
          </div>
          <Input
            placeholder="Pledger email (optional)"
            type="email"
            value={pledgeForm.pledger_email}
            onChange={(e) => setPledgeForm((p) => ({ ...p, pledger_email: e.target.value }))}
            disabled={creatingPledge}
          />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Checkbox
              checked={pledgeForm.create_payment_link}
              onCheckedChange={(checked) =>
                setPledgeForm((p) => ({ ...p, create_payment_link: checked === true }))
              }
              disabled={creatingPledge}
            />
            Generate a Razorpay payment link
          </label>
          <Button type="submit" disabled={creatingPledge} className="rounded-sm">
            {creatingPledge ? "Pledging…" : "Pledge"}
          </Button>
        </form>
      )}
    </section>
  );
}

function PledgeCard({
  pledge,
  tranches,
  milestones,
  canDecideProof,
  canRequestTranche,
  canDecideTranche,
  onPledgeUpdated,
  onTrancheCreated,
  onTrancheUpdated,
}: {
  pledge: Pledge;
  tranches: Tranche[];
  milestones: Milestone[];
  canDecideProof: boolean;
  canRequestTranche: boolean;
  canDecideTranche: boolean;
  onPledgeUpdated: (pledge: Pledge) => void;
  onTrancheCreated: (tranche: Tranche) => void;
  onTrancheUpdated: (tranche: Tranche) => void;
}) {
  const [proofForm, setProofForm] = useState({ reference: "", paid_amount: "" });
  const [submittingProof, setSubmittingProof] = useState(false);
  const [decidingProof, setDecidingProof] = useState(false);
  const [trancheForm, setTrancheForm] = useState({ milestone_id: "", amount: "" });
  const [requestingTranche, setRequestingTranche] = useState(false);
  const [decidingTrancheId, setDecidingTrancheId] = useState<string | null>(null);

  const canSubmitProof = pledge.status !== "funded" && pledge.status !== "proof_submitted";

  async function handleSubmitProof(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmittingProof(true);
    try {
      const updated = await submitPaymentProof(pledge.id, {
        reference: proofForm.reference.trim(),
        paid_amount: Number(proofForm.paid_amount),
      });
      onPledgeUpdated(updated);
      setProofForm({ reference: "", paid_amount: "" });
      toast.success("Payment proof submitted");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to submit payment proof");
    } finally {
      setSubmittingProof(false);
    }
  }

  async function handleDecideProof(approve: boolean) {
    setDecidingProof(true);
    try {
      const updated = await decidePaymentProof(pledge.id, approve);
      onPledgeUpdated(updated);
      toast.success(approve ? "Payment approved" : "Payment rejected");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to decide payment proof");
    } finally {
      setDecidingProof(false);
    }
  }

  async function handleRequestTranche(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!trancheForm.milestone_id) {
      toast.error("Select a milestone");
      return;
    }
    setRequestingTranche(true);
    try {
      const tranche = await requestTranche(pledge.id, {
        milestone_id: trancheForm.milestone_id,
        amount: Number(trancheForm.amount),
      });
      onTrancheCreated(tranche);
      setTrancheForm({ milestone_id: "", amount: "" });
      toast.success("Tranche requested");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to request tranche");
    } finally {
      setRequestingTranche(false);
    }
  }

  async function handleDecideTranche(trancheId: string, approve: boolean) {
    setDecidingTrancheId(trancheId);
    try {
      const updated = await decideTranche(pledge.id, trancheId, { approve });
      onTrancheUpdated(updated);
      toast.success(approve ? "Tranche released" : "Tranche rejected");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to decide tranche");
    } finally {
      setDecidingTrancheId(null);
    }
  }

  return (
    <Card className="rounded-sm border-border p-4 shadow-none text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{pledge.pledger_name}</span>
        <span className="text-muted-foreground">
          ₹{pledge.amount.toLocaleString("en-IN")} · {titleCase(pledge.status)}
        </span>
      </div>

      {canSubmitProof && (
        <form onSubmit={handleSubmitProof} className="mt-3 flex flex-wrap gap-2">
          <Input
            placeholder="Payment reference"
            value={proofForm.reference}
            onChange={(e) => setProofForm((p) => ({ ...p, reference: e.target.value }))}
            required
            disabled={submittingProof}
            className="h-8 max-w-[180px] text-xs"
          />
          <Input
            placeholder="Paid amount"
            type="number"
            min={1}
            value={proofForm.paid_amount}
            onChange={(e) => setProofForm((p) => ({ ...p, paid_amount: e.target.value }))}
            required
            disabled={submittingProof}
            className="h-8 max-w-[140px] text-xs"
          />
          <Button size="sm" type="submit" variant="outline" className="rounded-sm" disabled={submittingProof}>
            Submit proof
          </Button>
        </form>
      )}

      {pledge.status === "proof_submitted" && canDecideProof && (
        <div className="mt-3 flex gap-2">
          <Button
            size="sm"
            className="rounded-sm bg-black text-white hover:bg-slate-800"
            disabled={decidingProof}
            onClick={() => handleDecideProof(true)}
          >
            Approve payment
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-sm"
            disabled={decidingProof}
            onClick={() => handleDecideProof(false)}
          >
            Reject payment
          </Button>
        </div>
      )}

      {tranches.length > 0 && (
        <div className="mt-3 space-y-1 border-t border-border pt-3">
          <p className="text-xs font-medium text-muted-foreground">Tranches</p>
          {tranches.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
              <span>
                ₹{t.amount.toLocaleString("en-IN")} · {titleCase(t.status)}
              </span>
              {t.status === "requested" && canDecideTranche && (
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 rounded-sm px-2 text-xs"
                    disabled={decidingTrancheId === t.id}
                    onClick={() => handleDecideTranche(t.id, true)}
                  >
                    Release
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 rounded-sm px-2 text-xs"
                    disabled={decidingTrancheId === t.id}
                    onClick={() => handleDecideTranche(t.id, false)}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {canRequestTranche && milestones.length > 0 && (
        <form onSubmit={handleRequestTranche} className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Select
            value={trancheForm.milestone_id}
            onValueChange={(v) => setTrancheForm((p) => ({ ...p, milestone_id: v }))}
          >
            <SelectTrigger className="h-8 w-[160px] rounded-sm text-xs">
              <SelectValue placeholder="Milestone" />
            </SelectTrigger>
            <SelectContent>
              {milestones.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Amount"
            type="number"
            min={1}
            value={trancheForm.amount}
            onChange={(e) => setTrancheForm((p) => ({ ...p, amount: e.target.value }))}
            required
            disabled={requestingTranche}
            className="h-8 max-w-[120px] text-xs"
          />
          <Button size="sm" type="submit" variant="outline" className="rounded-sm" disabled={requestingTranche}>
            Request tranche
          </Button>
        </form>
      )}
    </Card>
  );
}
