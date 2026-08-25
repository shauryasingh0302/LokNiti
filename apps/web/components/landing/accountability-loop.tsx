import { Fragment } from "react";
import { ArrowDown, ArrowRight, Building2, CircleCheckBig, Landmark, Users } from "lucide-react";
import { LokNitiMonogram } from "../brand";
import { Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const NODES = [
  { title: "Citizen", icon: Users, verb: "reports" },
  { title: "LokNiti", icon: null, verb: "verifies & routes" },
  { title: "Authority", icon: Landmark, verb: "responds" },
  { title: "Community", icon: Building2, verb: "supports & observes" },
  { title: "Resolution", icon: CircleCheckBig, verb: null },
];

export function AccountabilityLoop() {
  return (
    <Section id="about" className="bg-muted/30">
      <SectionHeading
        eyebrow="About LokNiti"
        title="Accountability works as a loop, not a queue."
        description="LokNiti is a civic accountability platform. A report is verified, routed to the authority responsible, opened to the community that lives with the problem, and closed in public — where the outcome becomes part of the record that shapes the next report."
      />

      <Reveal className="mt-10">
        <div className="flex flex-col items-stretch lg:flex-row lg:items-center">
          {NODES.map((node) => (
            <Fragment key={node.title}>
              <div className="flex-1 rounded-xl border bg-card p-5 text-center shadow-sm">
                <span className="mx-auto flex size-10 items-center justify-center">
                  {node.icon ? (
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <node.icon className="size-5" aria-hidden="true" />
                    </span>
                  ) : (
                    <LokNitiMonogram className="size-10 rounded-lg text-[15px]" />
                  )}
                </span>
                <p className="mt-3 text-sm font-semibold tracking-tight text-foreground">
                  {node.title}
                </p>
              </div>

              {node.verb ? (
                <div className="flex items-center justify-center gap-2 py-3 lg:flex-col lg:gap-1 lg:px-3 lg:py-0">
                  <ArrowDown className="size-4 shrink-0 text-muted-foreground lg:hidden" aria-hidden="true" />
                  <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground lg:block" aria-hidden="true" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:text-center">
                    {node.verb}
                  </span>
                </div>
              ) : null}
            </Fragment>
          ))}
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-dashed bg-background p-5">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ArrowRight className="size-4 -rotate-180" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Becomes public record.</span>{" "}
            A resolved issue does not disappear — it stays visible, counts toward the
            responding authority&apos;s scorecard, and gives the next citizen who reports
            something evidence of what happened last time.
          </p>
        </div>
      </Reveal>
    </Section>
  );
}
