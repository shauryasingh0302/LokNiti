import { CircleAlert, Sparkles } from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import { Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const FIELDS = [
  { label: "Category", value: "Road Infrastructure" },
  { label: "Severity", value: "High" },
  { label: "Media Assessment", value: "Likely Authentic" },
];

const OBSERVATIONS = [
  "Damaged road surface",
  "Large pothole",
  "Potential traffic hazard",
];

export function AiSection() {
  return (
    <Section id="ai">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div>
          <SectionHeading
            eyebrow="Evidence"
            title="AI that helps keep civic evidence accountable."
            description="Every submitted piece of evidence can be analyzed before it becomes part of the public record."
          />
          <ul className="mt-8 space-y-4">
            {[
              {
                title: "Structured, not subjective",
                body: "Category, severity and confidence are recorded in the same shape for every report, so issues can be compared and routed.",
              },
              {
                title: "Attached to the public record",
                body: "The assessment travels with the issue thread — citizens and authorities see the same summary.",
              },
              {
                title: "Review, not verdict",
                body: "Assessments assist human review; officials and the community still see the original evidence.",
              },
            ].map((item) => (
              <li key={item.title} className="flex gap-3">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <Reveal>
          <div className="rounded-2xl border bg-gradient-to-b from-primary/[0.07] to-transparent p-2">
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Sparkles className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-semibold tracking-tight text-foreground">
                    AI Evidence Assessment
                  </h3>
                </div>
                <span className="rounded-full border border-dashed px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Product example
                </span>
              </div>

              <dl className="divide-y">
                {FIELDS.map((field) => (
                  <div key={field.label} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <dt className="text-sm text-muted-foreground">{field.label}</dt>
                    <dd className="text-sm font-medium text-foreground">{field.value}</dd>
                  </div>
                ))}
                <div className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-sm text-muted-foreground">Confidence</dt>
                    <dd className="text-sm font-medium text-foreground">94%</dd>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="lk-track-fill h-full rounded-full bg-primary" style={{ width: "94%" }} />
                  </div>
                </div>
              </dl>

              <div className="border-t px-5 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Observations
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {OBSERVATIONS.map((observation) => (
                    <Badge key={observation} variant="secondary" className="font-normal">
                      {observation}
                    </Badge>
                  ))}
                </div>
              </div>

              <p className="flex gap-2 border-t bg-muted/40 px-5 py-3.5 text-xs leading-relaxed text-muted-foreground">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                AI-generated assessments support review and should not be treated as
                forensic proof of authenticity.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
