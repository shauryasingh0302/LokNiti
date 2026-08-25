import { ArrowRight, FileText, Info } from "lucide-react";
import { Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

export function SchemesSection() {
  return (
    <Section id="schemes" className="bg-muted/30">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div>
          <SectionHeading
            eyebrow="Scheme assistance"
            title="Sometimes the solution already exists."
            description="When a civic problem may be addressed through an existing government scheme, LokNiti can surface relevant assistance and application information."
          />
          <p className="mt-6 flex gap-2 text-sm leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Not every issue maps to a scheme. Assistance is surfaced only where the
            reported category and circumstances suggest one may apply — the eligibility
            decision always rests with the administering department.
          </p>
        </div>

        <Reveal>
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Government Assistance
                </h3>
              </div>
              <span className="rounded-full border border-dashed px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Product example
              </span>
            </div>

            <div className="space-y-5 px-5 py-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Relevant Scheme
                </p>
                <p className="mt-1.5 text-base font-semibold tracking-tight text-foreground">
                  Agricultural Support Program
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Why it may apply
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  This issue may qualify based on the reported category and circumstances.
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Application
                </p>
                {/* Static element, not a control: real scheme links belong to the
                    administering department and are resolved inside the product. */}
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-sm font-medium text-foreground">
                  View Details
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
