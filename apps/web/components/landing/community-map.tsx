import Link from "next/link";
import { Button } from "@repo/ui/components/button";
import { ArrowRight } from "lucide-react";
import { MockupFrame, Section, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const CATEGORIES = [
// Monochrome palette: categories separate by lightness, not hue, so the ramp
// steps far enough between rungs to stay tellable apart at pin size.
  { key: "roads", label: "Roads", dot: "bg-primary", ring: "ring-primary/20" },
  { key: "water", label: "Water", dot: "bg-primary/75", ring: "ring-primary/15" },
  { key: "sanitation", label: "Sanitation", dot: "bg-primary/55", ring: "ring-primary/12" },
  { key: "safety", label: "Safety", dot: "bg-primary/38", ring: "ring-primary/10" },
  { key: "infrastructure", label: "Infrastructure", dot: "bg-primary/24", ring: "ring-primary/10" },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]["key"];

const MARKERS: { x: number; y: number; category: CategoryKey; label: string }[] = [
  { x: 21, y: 28, category: "roads", label: "Road damage reports" },
  { x: 40, y: 16, category: "water", label: "Water supply reports" },
  { x: 62, y: 24, category: "sanitation", label: "Sanitation reports" },
  { x: 80, y: 42, category: "roads", label: "Road damage reports" },
  { x: 32, y: 52, category: "safety", label: "Public safety reports" },
  { x: 52, y: 46, category: "infrastructure", label: "Infrastructure reports" },
  { x: 70, y: 72, category: "water", label: "Water supply reports" },
  { x: 26, y: 78, category: "sanitation", label: "Sanitation reports" },
  { x: 47, y: 82, category: "roads", label: "Road damage reports" },
];

/** City blocks, laid out so the gaps between them read as the street grid. */
const BLOCKS = [
  { x: 16, y: 16, w: 150, h: 104 },
  { x: 184, y: 16, w: 168, h: 104 },
  { x: 370, y: 16, w: 132, h: 104 },
  { x: 520, y: 16, w: 150, h: 104 },
  { x: 688, y: 16, w: 96, h: 104 },
  { x: 16, y: 138, w: 150, h: 118 },
  { x: 184, y: 138, w: 168, h: 118 },
  { x: 520, y: 138, w: 150, h: 118 },
  { x: 688, y: 138, w: 96, h: 118 },
  { x: 16, y: 274, w: 150, h: 110 },
  { x: 184, y: 274, w: 110, h: 110 },
  { x: 312, y: 274, w: 190, h: 110 },
  { x: 520, y: 274, w: 264, h: 110 },
];

export function CommunityMapSection() {
  return (
    <Section id="map">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading
          eyebrow="Community view"
          title="See what your community is facing."
          description="Civic problems are geographic. Reports cluster into streets, wards and districts — and the pattern is as public as the individual issue."
        />
        <Button asChild variant="outline" className="hidden sm:inline-flex">
          <Link href="/challenges">
            Explore Issues
            <ArrowRight />
          </Link>
        </Button>
      </div>

      <Reveal className="mt-10">
        <MockupFrame label="Issue map · District view">
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-xl border bg-background sm:aspect-[16/9] lg:aspect-[2/1]">
            {/* Stylised district geometry — a lightweight stand-in for the
                geocoded map inside the product, drawn inline so the landing
                page adds no mapping dependency. */}
            <svg
              viewBox="0 0 800 400"
              className="absolute inset-0 size-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <rect x="0" y="0" width="800" height="400" fill="var(--color-muted)" opacity="0.5" />

              {/* Blocks */}
              <g fill="var(--color-background)" stroke="var(--color-border)" strokeWidth="1.5">
                {BLOCKS.map((block) => (
                  <rect
                    key={`${block.x}-${block.y}`}
                    x={block.x}
                    y={block.y}
                    width={block.w}
                    height={block.h}
                    rx="6"
                  />
                ))}
              </g>

              {/* Green space + water body */}
              <rect x="370" y="138" width="132" height="118" rx="8" fill="var(--color-muted-foreground)" fillOpacity="0.12" stroke="var(--color-muted-foreground)" strokeOpacity="0.3" strokeWidth="1.5" />
              <path
                d="M0 336 C 120 322, 210 366, 330 352 C 450 338, 540 372, 660 358 C 720 351, 764 362, 800 356 L800 400 L0 400 Z"
                fill="var(--color-muted-foreground)"
                fillOpacity="0.16"
                stroke="var(--color-muted-foreground)"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />

              {/* Arterial roads drawn over the block gaps */}
              <g stroke="var(--color-border)" strokeWidth="1.5" strokeDasharray="8 10" opacity="0.9" fill="none">
                <path d="M0 129 H800" />
                <path d="M0 265 H800" />
                <path d="M175 0 V400" />
                <path d="M511 0 V400" />
                <path d="M679 0 V400" />
              </g>

              <g
                fill="var(--color-muted-foreground)"
                opacity="0.55"
                fontSize="11"
                fontFamily="inherit"
                letterSpacing="0.08em"
              >
                <text x="30" y="40">WARD 12</text>
                <text x="198" y="40">WARD 14</text>
                <text x="534" y="40">SECTOR 4</text>
                <text x="384" y="162">CITY PARK</text>
                <text x="30" y="298">WARD 09</text>
              </g>
            </svg>

            {MARKERS.map((marker, index) => {
              const category = CATEGORIES.find((item) => item.key === marker.category)!;
              return (
                <Link
                  key={`${marker.category}-${index}`}
                  href="/challenges"
                  aria-label={`${category.label} — open the issue feed`}
                  title={marker.label}
                  className="lk-pin absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    left: `${marker.x}%`,
                    top: `${marker.y}%`,
                    animationDelay: `${200 + index * 70}ms`,
                  }}
                >
                  <span
                    className={`block size-3.5 rounded-full ring-[5px] ring-offset-2 ring-offset-background transition-transform duration-200 hover:scale-125 ${category.dot} ${category.ring}`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            {CATEGORIES.map((category) => (
              <span key={category.key} className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className={`size-2 rounded-full ${category.dot}`} aria-hidden="true" />
                {category.label}
              </span>
            ))}
          </div>
        </MockupFrame>
      </Reveal>

      <Button asChild variant="outline" className="mt-6 w-full sm:hidden">
        <Link href="/challenges">
          Explore Issues
          <ArrowRight />
        </Link>
      </Button>
    </Section>
  );
}
