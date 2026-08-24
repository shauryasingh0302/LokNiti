import Link from "next/link";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { api, type ImpactSummary } from "../lib/api";
import { titleCase } from "../lib/format";

async function getImpactSummary(): Promise<ImpactSummary | null> {
  try {
    return await api.get<ImpactSummary>("/api/dashboard/public-scorecard");
  } catch {
    // The API may be unreachable in some environments (e.g. static builds) —
    // degrade to a stat-free landing page rather than failing to render.
    return null;
  }
}

const STEPS = [
  {
    title: "Report",
    body: "Citizens, panchayats, and ULBs submit a civic challenge with a location and photo evidence.",
  },
  {
    title: "Review",
    body: "Duplicate and low-confidence reports are flagged for government review before routing.",
  },
  {
    title: "Claim",
    body: "Faculty teams claim verified challenges as academic projects, with students earning NEP credit.",
  },
  {
    title: "Verify & Resolve",
    body: "Panchayat field verification with OTP and geofencing confirms real-world deployment.",
  },
];

export default async function Home() {
  const summary = await getImpactSummary();

  return (
    <div className="w-full">
      <header className="flex w-full items-center justify-end bg-black px-6 pt-6">
        <Button
          asChild
          size="sm"
          variant="outline"
          className="rounded-sm border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
        >
          <Link href="/login">Log In</Link>
        </Button>
      </header>
      <section className="border-b bg-black px-6 pb-24 pt-16 text-white md:pb-32 md:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          <span className="text-sm font-medium uppercase tracking-[0.2em] text-white/50">
            LokNiti
          </span>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            Jan se Samadhan Tak
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base text-white/60 md:text-lg">
            From citizens to solutions. Report civic challenges, match them
            with student and industry teams, and track verified impact from
            report to resolution.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="rounded-sm bg-white text-black hover:bg-white/90"
            >
              <Link href="/challenges/new">Report an Issue</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-sm border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/challenges">Browse Challenges</Link>
            </Button>
          </div>
        </div>
      </section>

      {summary && (
        <section className="border-b px-6 py-12">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 md:grid-cols-4">
            <Stat label="Challenges Reported" value={summary.challenges_reported} />
            <Stat label="Verified Solutions" value={summary.verified_solutions} />
            <Stat
              label="Resolution Rate"
              value={`${summary.resolution_rate}%`}
            />
            <Stat
              label="Funds Pledged"
              value={`₹${summary.funds_pledged.toLocaleString("en-IN")}`}
            />
          </div>
        </section>
      )}

      <section className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-semibold tracking-tight md:text-3xl">
            How it works
          </h2>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-4">
            {STEPS.map((step, index) => (
              <Card key={step.title} className="rounded-sm border-slate-200 p-6 shadow-none">
                <span className="text-xs font-medium text-slate-400">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{step.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {summary && Object.keys(summary.challenges_by_domain).length > 0 && (
        <section className="border-t px-6 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-xl font-semibold tracking-tight">
              Challenges by domain
            </h2>
            <div className="mt-6 flex flex-wrap gap-2">
              {Object.entries(summary.challenges_by_domain).map(([domain, count]) => (
                <span
                  key={domain}
                  className="rounded-sm border border-slate-200 px-3 py-1.5 text-sm text-slate-700"
                >
                  {titleCase(domain)} · {count}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className="border-t px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 text-sm text-slate-500 md:flex-row md:items-center">
          <span>© {new Date().getFullYear()} LokNiti</span>
          <span>Ministry-agnostic civic problem-solving platform</span>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="text-center">
      <div className="text-2xl font-semibold tracking-tight md:text-3xl">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-slate-500">{label}</div>
    </div>
  );
}
