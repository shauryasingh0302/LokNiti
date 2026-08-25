import { Building2, Megaphone, ScrollText } from "lucide-react";
import { Card } from "@repo/ui/components/card";
import { cn } from "@repo/ui/lib/utils";
import { Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const CARDS = [
  {
    icon: Building2,
    title: "Government Portals",
    body: "Complaints often become private ticket numbers with limited public visibility.",
    highlight: false,
  },
  {
    icon: Megaphone,
    title: "Social Media",
    body: "Issues can gain attention, but visibility depends on virality rather than structured accountability.",
    highlight: false,
  },
  {
    icon: ScrollText,
    title: "LokNiti",
    body: "Every issue becomes a public, trackable accountability thread.",
    highlight: true,
  },
];

export function ProblemSection() {
  return (
    <Section id="problem">
      <SectionHeading
        eyebrow="The gap"
        title="Civic problems shouldn't disappear into a complaint number."
        description="Where a report goes decides whether anything happens next."
      />

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {CARDS.map((card, index) => (
          <Reveal key={card.title} delay={index * 90} className="h-full">
            <Card
              className={cn(
                "h-full gap-0 p-6 shadow-none",
                card.highlight ? "border-primary/30 bg-primary/[0.04]" : "bg-card",
              )}
            >
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-lg border",
                  card.highlight
                    ? "border-primary/20 bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <card.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{card.body}</p>
            </Card>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
