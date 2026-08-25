import { BadgeCheck, MapPin, ShieldAlert, ThumbsUp } from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import { cn } from "@repo/ui/lib/utils";
import { MockupFrame, Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

type Role = "citizen" | "official" | "panchayat" | "officer";

const ROLE_STYLES: Record<Role, { label: string; className: string }> = {
  citizen: { label: "Citizen", className: "bg-muted text-muted-foreground" },
  official: { label: "Official Authority", className: "bg-primary/10 text-primary" },
  // Distinguished by border treatment rather than hue, so the four roles stay
  // separable in the monochrome palette.
  panchayat: { label: "Panchayat Official", className: "border border-border bg-background text-foreground" },
  officer: {
    label: "Resolving Officer",
    className: "border border-dashed border-foreground/45 bg-background text-foreground",
  },
};

function RoleBadge({ role, className }: { role: Role; className?: string }) {
  const style = ROLE_STYLES[role];
  return (
    <Badge className={cn("font-medium", style.className, className)}>{style.label}</Badge>
  );
}

const COMMENTS = [
  { author: "@r_sharma", role: "citizen" as Role, body: "This has been here for two weeks.", meta: "3 days ago" },
  { author: "@meera_k", role: "citizen" as Role, body: "The same road is damaged near the intersection.", meta: "2 days ago" },
];

export function IssueThreadSection() {
  return (
    <Section id="thread" className="bg-muted/30">
      <SectionHeading
        eyebrow="Public thread"
        title="An issue doesn't end when you press Submit."
        description="Reports stay open in public — supported by neighbours, answered by the authority responsible, and readable by anyone."
      />

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-8">
        <Reveal>
          <MockupFrame label="Issue thread · Public view" contentClassName="p-0 sm:p-0">
            <div className="border-b p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                    Large Pothole Near University Gate
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    Delhi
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

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  Reported by
                  <span className="font-medium text-foreground">@citizen</span>
                  <RoleBadge role="citizen" />
                </span>
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <ThumbsUp className="size-4 text-primary" aria-hidden="true" />
                  124 Supporters
                </span>
              </div>
            </div>

            <div className="border-b p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Community
              </p>
              <ul className="mt-4 space-y-4">
                {COMMENTS.map((comment) => (
                  <li key={comment.author} className="flex gap-3">
                    <span
                      className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                      aria-hidden="true"
                    >
                      {comment.author.slice(1, 3).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{comment.author}</span>
                        <RoleBadge role={comment.role} />
                        <span className="text-xs text-muted-foreground">{comment.meta}</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {comment.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-primary/[0.04] p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Official Response
              </p>
              <div className="mt-4 flex gap-3">
                <span
                  className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <BadgeCheck className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">Municipal Authority</span>
                    <RoleBadge role="official" />
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Response received — inspection scheduled and repair work assigned to the
                    ward engineering team.
                  </p>
                </div>
              </div>
            </div>
          </MockupFrame>
        </Reveal>

        <Reveal delay={120} className="h-full">
          <div className="flex h-full flex-col justify-center rounded-2xl border bg-card p-6">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Who is speaking is never ambiguous
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Every participant in a thread carries their role, so a citizen comment is
              never mistaken for an official commitment.
            </p>
            <ul className="mt-5 space-y-3">
              {(Object.keys(ROLE_STYLES) as Role[]).map((role) => (
                <li key={role} className="flex items-center gap-3">
                  <RoleBadge role={role} />
                  <span className="text-xs text-muted-foreground">
                    {role === "citizen" && "Reports, supports and discusses"}
                    {role === "official" && "Responds on behalf of a department"}
                    {role === "panchayat" && "Confirms local ground truth"}
                    {role === "officer" && "Owns the resolution"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
