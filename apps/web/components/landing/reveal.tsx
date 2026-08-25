"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@repo/ui/lib/utils";

/**
 * Scroll-reveal wrapper for the landing page.
 *
 * Sets `data-visible` the first time the element crosses into the viewport;
 * the keyframes themselves live in app/globals.css so nested decorations
 * (timeline fills, map pins) can animate off the same attribute without each
 * needing its own observer. Falls back to visible when IntersectionObserver is
 * unavailable, and reduced-motion users skip the animation entirely.
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    // If the observer never delivers its first callback, the content would sit
    // at opacity 0 forever — reveal it rather than hiding a whole section.
    let delivered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        delivered = true;
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    observer.observe(node);
    const fallback = window.setTimeout(() => {
      if (!delivered) setVisible(true);
    }, 1200);
    return () => {
      window.clearTimeout(fallback);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn("lk-reveal", className)}
      data-visible={visible ? "true" : undefined}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
