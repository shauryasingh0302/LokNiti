import Link from "next/link";
import { LokNitiWordmark } from "../brand";

const COLUMNS = [
  {
    title: "Platform",
    links: [
      { label: "How It Works", href: "/#how-it-works" },
      { label: "Issues", href: "/challenges" },
      { label: "Accountability", href: "/#accountability" },
      { label: "About", href: "/#about" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Sign up", href: "/signup" },
      { label: "Report an Issue", href: "/challenges/new" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
          <div>
            <LokNitiWordmark className="text-[17px]" />
            <p className="mt-2.5 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
              Civic Accountability Platform — from report to resolution, in public.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
                {column.title}
              </p>
              <ul className="mt-3.5 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-9 flex flex-col gap-1.5 border-t pt-5 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} LokNiti</span>
          <span>Jan se Samadhan Tak</span>
        </div>
      </div>
    </footer>
  );
}
