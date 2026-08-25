import { Camera, Cpu, Landmark, MessagesSquare, CircleCheckBig } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import { Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const STEPS = [
  {
    number: "01",
    title: "Report",
    body: "Upload a photo or video and describe the civic problem.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Verify",
    body: "AI analyzes the submitted evidence and assesses the issue.",
    icon: Cpu,
  },
  {
    number: "03",
    title: "Identify",
    body: "The platform determines the relevant authority.",
    icon: Landmark,
  },
  {
    number: "04",
    title: "Engage",
    body: "The issue becomes a public thread where citizens can support and discuss it.",
    icon: MessagesSquare,
  },
  {
    number: "05",
    title: "Resolve",
    body: "Track authority responses and resolution progress publicly.",
    icon: CircleCheckBig,
  },
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" className="bg-muted/30">
      <SectionHeading
        eyebrow="How LokNiti works"
        title="From a photo to public accountability."
        description="Five steps, each one visible to the people the problem affects."
      />

      <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
        {STEPS.map((step, index) => (
          <li
            key={step.number}
            className={cn(
              "relative",
              index < STEPS.length - 1 &&
                "lg:after:absolute lg:after:left-[3.25rem] lg:after:-right-6 lg:after:top-5 lg:after:h-px lg:after:bg-border lg:after:content-['']",
            )}
          >
            <Reveal delay={index * 80}>
              <span className="relative z-10 flex size-10 items-center justify-center rounded-full border bg-background text-primary">
                <step.icon className="size-[18px]" aria-hidden="true" />
              </span>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {step.number}
              </p>
              <h3 className="mt-1 text-base font-semibold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}
