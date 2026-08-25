import Link from "next/link";
import { Button } from "@repo/ui/components/button";
import { ArrowRight, Eye } from "lucide-react";

export function FinalCta() {
  return (
    <section className="relative overflow-hidden border-t bg-background">
      <div className="lk-grid pointer-events-none absolute inset-x-0 top-0 h-[380px]" aria-hidden="true" />
      <div
        className="pointer-events-none absolute left-1/2 top-[-140px] h-[320px] w-[760px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-6xl px-5 py-16 text-center sm:px-6 sm:py-20 lg:px-8">
        <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          Your neighbourhood deserves to be heard.
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Report a problem. Bring visibility to it. Follow it through to resolution.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/challenges/new">
              Report an Issue
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
            <Link href="/challenges">Explore Civic Issues</Link>
          </Button>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Eye className="size-4 shrink-0 text-primary" aria-hidden="true" />
          Every report. Every response. Every resolution — visible.
        </p>
      </div>
    </section>
  );
}
