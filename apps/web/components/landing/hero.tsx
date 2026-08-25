import Link from "next/link";
import { Button } from "@repo/ui/components/button";
import { Badge } from "@repo/ui/components/badge";
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  MapPin,
  MessageSquare,
  ShieldAlert,
  ThumbsUp,
  Timer,
} from "lucide-react";
import { MetricTile, MockupFrame } from "./primitives";
import { LifecycleTimeline } from "./lifecycle-timeline";
import { Reveal } from "./reveal";

const LIFECYCLE = [
  { label: "Reported", state: "done" },
  { label: "AI Verified", state: "done" },
  { label: "Authority Identified", state: "done" },
  { label: "Response", state: "done" },
  { label: "Resolved", state: "active" },
] as const;

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="lk-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]" aria-hidden="true" />
      <div
        className="pointer-events-none absolute left-1/2 top-[-180px] -z-10 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="mx-auto w-full max-w-6xl px-5 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8 lg:pb-20">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <div>
            <Badge variant="outline" className="gap-1.5 border-primary/25 bg-primary/5 px-3 py-1 text-primary">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              Civic Accountability Platform
            </Badge>

            <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
              Report Problems.
              <br />
              Hold Power Accountable.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              LokNiti turns everyday civic problems into transparent, trackable
              public issues — connecting citizens, communities and authorities
              from report to resolution.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/challenges/new">
                  Report an Issue
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <Link href="/challenges">Explore Issues</Link>
              </Button>
            </div>

            <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Eye className="size-4 shrink-0 text-primary" aria-hidden="true" />
              Every report. Every response. Every resolution — visible.
            </p>
          </div>

          <Reveal>
            <HeroVisual />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <MockupFrame label="Issue · #LN-2481" className="lg:ml-auto lg:max-w-[620px]">
      <div className="rounded-xl border bg-background p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Pothole on Main Road
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              Ward 12 · Central District
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Badge className="gap-1 bg-primary/10 text-primary">
              <BadgeCheck className="size-3" aria-hidden="true" />
              AI Verified
            </Badge>
            <Badge variant="outline" className="gap-1 border-foreground/30 bg-foreground/[0.06] text-foreground">
              <ShieldAlert className="size-3" aria-hidden="true" />
              High Priority
            </Badge>
          </div>
        </div>

        <div className="mt-5 border-t pt-5">
          <LifecycleTimeline steps={[...LIFECYCLE]} fill={0.75} />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <MetricTile
          label="Community Support"
          value="124"
          hint="citizens backing this"
          icon={<ThumbsUp className="size-3.5" aria-hidden="true" />}
        />
        <MetricTile
          label="Authority Response"
          value="Received"
          hint="Municipal Department"
          icon={<MessageSquare className="size-3.5" aria-hidden="true" />}
        />
        <MetricTile
          label="Resolution"
          value="In Progress"
          hint="last update 2 days ago"
          icon={<Timer className="size-3.5" aria-hidden="true" />}
        />
      </div>
    </MockupFrame>
  );
}
