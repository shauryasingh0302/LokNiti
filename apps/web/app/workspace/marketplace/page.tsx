"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui/components/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Building2, Tag } from "lucide-react";
import { toast } from "sonner";
import {
  ApiError,
  createOffer,
  listOffers,
  listPartners,
  OFFER_TYPES,
  registerPartner,
  type Offer,
  type OfferType,
  type Partner,
} from "../../../lib/api";
import { titleCase } from "../../../lib/format";

const MANAGE_ROLES = new Set(["industry", "admin"]);

export default function MarketplacePage() {
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canManage = role && MANAGE_ROLES.has(role);

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Marketplace</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Industry partners and the funding/mentorship/equipment offers they extend to projects.
          </p>
        </div>

        <Tabs defaultValue="partners">
          <TabsList>
            <TabsTrigger value="partners">Partners</TabsTrigger>
            <TabsTrigger value="offers">Offers</TabsTrigger>
          </TabsList>
          <TabsContent value="partners" className="mt-4">
            <PartnersPanel canManage={!!canManage} />
          </TabsContent>
          <TabsContent value="offers" className="mt-4">
            <OffersPanel canManage={!!canManage} />
          </TabsContent>
        </Tabs>
    </main>
  );
}

function PartnersPanel({ canManage }: { canManage: boolean }) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [sector, setSector] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", sector: "", website: "" });

  function load(sectorFilter?: string) {
    setLoading(true);
    setError(null);
    listPartners(sectorFilter || undefined)
      .then(setPartners)
      .catch((err) => {
        const message = err instanceof ApiError ? err.message : "Failed to load partners";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listPartners()
      .then((data) => {
        if (!cancelled) setPartners(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Failed to load partners");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreating(true);
    try {
      const partner = await registerPartner({
        name: form.name.trim(),
        sector: form.sector.trim(),
        website: form.website.trim() || undefined,
      });
      setPartners((prev) => [partner, ...prev]);
      setForm({ name: "", sector: "", website: "" });
      toast.success("Partner registered");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to register partner");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex max-w-xs gap-2">
        <Input
          placeholder="Filter by sector"
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(sector)}
        />
        <Button variant="outline" className="rounded-sm" onClick={() => load(sector)}>
          Filter
        </Button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Spinner className="size-5 text-muted-foreground" />
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && !error && partners.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 />
            </EmptyMedia>
            <EmptyTitle>No partners registered yet</EmptyTitle>
            <EmptyDescription>
              {canManage
                ? "Register your organization below to start extending offers to projects."
                : "Industry partners will appear here once they register."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {partners.map((p) => (
          <Card key={p.id} className="rounded-sm border-border p-4 shadow-none text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">{p.name}</span>
              {p.verified && <Badge>Verified</Badge>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{p.sector}</p>
            {p.districts.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">{p.districts.join(", ")}</p>
            )}
          </Card>
        ))}
      </div>

      {canManage && (
        <form onSubmit={handleCreate} className="max-w-md space-y-2 rounded-sm border border-border p-4">
          <p className="text-sm font-medium">Register a partner</p>
          <Input
            placeholder="Organization name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
            disabled={creating}
          />
          <Input
            placeholder="Sector"
            value={form.sector}
            onChange={(e) => setForm((p) => ({ ...p, sector: e.target.value }))}
            required
            disabled={creating}
          />
          <Input
            placeholder="Website (optional)"
            type="url"
            value={form.website}
            onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
            disabled={creating}
          />
          <Button type="submit" disabled={creating} className="rounded-sm">
            {creating ? "Registering…" : "Register"}
          </Button>
        </form>
      )}
    </div>
  );
}

const emptyOfferForm = {
  partner_id: "",
  project_id: "",
  offer_type: "" as OfferType | "",
  title: "",
  details: "",
  amount: "",
  mentorship_hours: "",
};

function OffersPanel({ canManage }: { canManage: boolean }) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyOfferForm);

  function load(filter?: string) {
    setLoading(true);
    setError(null);
    listOffers(filter || undefined)
      .then(setOffers)
      .catch((err) => {
        const message = err instanceof ApiError ? err.message : "Failed to load offers";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    setError(null);
    Promise.all([listOffers(), canManage ? listPartners() : Promise.resolve([])])
      .then(([offerData, partnerData]) => {
        if (cancelled) return;
        setOffers(offerData);
        setPartners(partnerData);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Failed to load offers");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.partner_id || !form.offer_type) {
      toast.error("Select a partner and an offer type");
      return;
    }
    setCreating(true);
    try {
      const offer = await createOffer(form.partner_id, {
        project_id: form.project_id.trim(),
        offer_type: form.offer_type,
        title: form.title.trim(),
        details: form.details.trim(),
        amount: form.amount ? Number(form.amount) : undefined,
        mentorship_hours: form.mentorship_hours ? Number(form.mentorship_hours) : undefined,
      });
      setOffers((prev) => [offer, ...prev]);
      setForm(emptyOfferForm);
      toast.success("Offer created");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create offer");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex max-w-xs gap-2">
        <Input
          placeholder="Filter by project ID"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(projectFilter)}
        />
        <Button variant="outline" className="rounded-sm" onClick={() => load(projectFilter)}>
          Filter
        </Button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Spinner className="size-5 text-muted-foreground" />
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && !error && offers.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Tag />
            </EmptyMedia>
            <EmptyTitle>No offers yet</EmptyTitle>
            <EmptyDescription>
              {canManage
                ? "Create an offer below to extend funding, mentorship, or equipment to a project."
                : "Offers from industry partners will appear here."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {offers.map((o) => (
          <Card key={o.id} className="rounded-sm border-border p-4 shadow-none text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">{o.title}</span>
              <Badge variant="outline">{titleCase(o.offer_type)}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">From {o.partner_name}</p>
            <p className="mt-2 text-xs">{o.details}</p>
            {o.amount > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                ₹{o.amount.toLocaleString("en-IN")}
              </p>
            )}
          </Card>
        ))}
      </div>

      {canManage && (
        <form onSubmit={handleCreate} className="max-w-md space-y-2 rounded-sm border border-border p-4">
          <p className="text-sm font-medium">Create an offer</p>
          <Select value={form.partner_id} onValueChange={(v) => setForm((p) => ({ ...p, partner_id: v }))}>
            <SelectTrigger className="rounded-sm">
              <SelectValue placeholder="Your partner organization" />
            </SelectTrigger>
            <SelectContent>
              {partners.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Project ID"
            value={form.project_id}
            onChange={(e) => setForm((p) => ({ ...p, project_id: e.target.value }))}
            required
            disabled={creating}
          />
          <Select
            value={form.offer_type}
            onValueChange={(v) => setForm((p) => ({ ...p, offer_type: v as OfferType }))}
          >
            <SelectTrigger className="rounded-sm">
              <SelectValue placeholder="Offer type" />
            </SelectTrigger>
            <SelectContent>
              {OFFER_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {titleCase(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            required
            disabled={creating}
          />
          <Textarea
            placeholder="Details"
            value={form.details}
            onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))}
            required
            disabled={creating}
            rows={3}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              placeholder="Amount (optional)"
              type="number"
              min={0}
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              disabled={creating}
            />
            <Input
              placeholder="Mentorship hours (optional)"
              type="number"
              min={0}
              value={form.mentorship_hours}
              onChange={(e) => setForm((p) => ({ ...p, mentorship_hours: e.target.value }))}
              disabled={creating}
            />
          </div>
          <Button type="submit" disabled={creating} className="rounded-sm">
            {creating ? "Creating…" : "Create offer"}
          </Button>
        </form>
      )}
    </div>
  );
}
