"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import { authClient } from "@repo/auth";
import { cn } from "@repo/ui/lib/utils";
import { toast } from "sonner";
import { LogOut, Menu, X } from "lucide-react";
import { LokNitiWordmark } from "../brand";

const NAV_LINKS = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Explore Issues", href: "/challenges" },
  { label: "Accountability", href: "/#accountability" },
  { label: "About", href: "/#about" },
];

export function LandingNav() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  // Anonymous visitors get a single "Log in" action; signed-in visitors get
  // their way into the authenticated app plus a way out of it.
  const { data: session } = authClient.useSession();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function handleSignOut() {
    setSigningOut(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          toast.success("Signed out");
          setOpen(false);
          // Stay on the landing page, but re-render it as an anonymous visitor.
          router.refresh();
        },
        onError: () => {
          toast.error("Failed to sign out");
        },
      },
    });
    setSigningOut(false);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-all duration-200",
        scrolled || open
          ? "border-border bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70"
          : "border-transparent bg-background",
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-8">
        <div
          className={cn(
            "flex items-center justify-between gap-4 transition-all duration-200",
            scrolled ? "h-14" : "h-16",
          )}
        >
          <Link
            href="/"
            aria-label="LokNiti home"
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LokNitiWordmark />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {session ? (
              <>
                <Button asChild size="sm">
                  <Link href="/workspace">Dashboard</Link>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSignOut}
                  disabled={signingOut}
                >
                  <LogOut />
                  Logout
                </Button>
              </>
            ) : (
              <Button asChild size="sm">
                <Link href="/login">Log in</Link>
              </Button>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {open ? (
        <div id="landing-mobile-nav" className="border-t bg-background md:hidden">
          <nav
            aria-label="Primary"
            className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-5 py-4 sm:px-6"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t pt-4">
              {session ? (
                <>
                  <Button asChild onClick={() => setOpen(false)}>
                    <Link href="/workspace">Dashboard</Link>
                  </Button>
                  <Button variant="outline" onClick={handleSignOut} disabled={signingOut}>
                    <LogOut />
                    Logout
                  </Button>
                </>
              ) : (
                <Button asChild onClick={() => setOpen(false)}>
                  <Link href="/login">Log in</Link>
                </Button>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
