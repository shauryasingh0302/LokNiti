import { Gauge, Timer, TrendingUp } from "lucide-react";
import { MockupFrame, Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

interface AuthorityRow {
  authority: string;
  issues: number;
  resolved: number;
  responseTime: string;
  score: number;
}

const ROWS: AuthorityRow[] = [
  { authority: "Municipal Department", issues: 128, resolved: 94, responseTime: "2.4 days", score: 87 },
  { authority: "Water Department", issues: 96, resolved: 71, responseTime: "3.1 days", score: 79 },
  { authority: "Public Works", issues: 143, resolved: 102, responseTime: "2.8 days", score: 84 },
];

export function AccountabilitySection() {
  return (
    <Section id="accountability">
      <SectionHeading
        eyebrow="Public scorecard"
        title="See who is responding — and who isn't."
        description="Performance is measured through observable resolution outcomes and response times — not self-reported claims."
      />

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
        <Reveal>
          <MockupFrame label="Authority accountability · Public scorecard" contentClassName="p-0 sm:p-0">
            {/* Table from sm up; the same rows stack as cards on phones so the
                mockup never forces a horizontal scroll. */}
            <table className="hidden w-full text-sm sm:table">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th scope="col" className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Authority
                  </th>
                  <th scope="col" className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Issues
                  </th>
                  <th scope="col" className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Resolved
                  </th>
                  <th scope="col" className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Response
                  </th>
                  <th scope="col" className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Score
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ROWS.map((row) => (
                  <tr key={row.authority}>
                    <td className="px-5 py-4 font-medium text-foreground">{row.authority}</td>
                    <td className="px-3 py-4 text-right tabular-nums text-muted-foreground">{row.issues}</td>
                    <td className="px-3 py-4 text-right tabular-nums text-muted-foreground">{row.resolved}</td>
                    <td className="px-3 py-4 text-right tabular-nums text-muted-foreground">{row.responseTime}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
                          <span
                            className="lk-track-fill block h-full rounded-full bg-primary"
                            style={{ width: `${row.score}%` }}
                          />
                        </span>
                        <span className="w-6 text-right font-semibold tabular-nums text-foreground">
                          {row.score}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y sm:hidden">
              {ROWS.map((row) => (
                <li key={row.authority} className="p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-foreground">{row.authority}</span>
                    <span className="text-sm font-semibold tabular-nums text-primary">{row.score}</span>
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Issues</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-foreground">{row.issues}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Resolved</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-foreground">{row.resolved}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Response</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-foreground">{row.responseTime}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </MockupFrame>
        </Reveal>

        <Reveal delay={120} className="h-full">
          <ul className="flex h-full flex-col gap-4">
            {[
              {
                icon: TrendingUp,
                title: "Resolution outcomes",
                body: "How many reported issues actually reached a resolved state.",
              },
              {
                icon: Timer,
                title: "Response time",
                body: "How long an authority takes to acknowledge an issue in public.",
              },
              {
                icon: Gauge,
                title: "A comparable score",
                body: "Outcomes and responsiveness combined into one figure anyone can read.",
              },
            ].map((item) => (
              <li key={item.title} className="flex-1 rounded-xl border bg-card p-5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <item.icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
