import { cn } from "@repo/ui/lib/utils";

/**
 * LokNiti has no drawn mark — the name *is* the logo.
 *
 * The identity comes from type alone: weight contrast across the compound
 * ("Lok" light against "Niti" bold), tight tracking that binds the two halves
 * into a single unit, and a baseline dot that closes it. Being text rather than
 * artwork, it inherits colour from its container, stays crisp at any size, and
 * costs no request.
 */
export function LokNitiWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-baseline text-[19px] leading-none tracking-[-0.045em] text-foreground",
        className,
      )}
    >
      <span className="font-light">Lok</span>
      <span className="font-bold">Niti</span>
      {/* Empty inline-flex child: its bottom edge is its baseline, so the dot
          sits on the type's baseline without any manual nudging. */}
      <span
        aria-hidden="true"
        className="ml-[0.14em] size-[0.21em] rounded-full bg-current"
      />
    </span>
  );
}

/**
 * Square lockup for slots too small for the full wordmark — icon-sized tiles,
 * and the collapsed dashboard sidebar. Same weight contrast as the wordmark,
 * reduced to the name's initials.
 */
export function LokNitiMonogram({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        // Type size lives on the wrapper so a caller sizing the tile can scale
        // the glyph with it — twMerge lets `text-*` in `className` win.
        "inline-flex size-8 shrink-0 select-none items-center justify-center rounded-[10px] bg-foreground text-[13px] leading-none tracking-[-0.06em] text-background",
        className,
      )}
    >
      <span className="font-light">L</span>
      <span className="font-bold">N</span>
    </span>
  );
}
