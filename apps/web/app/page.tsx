import type { Metadata } from "next";
import { publicScorecard, type ImpactSummary } from "../lib/api";
import { LandingNav } from "../components/landing/landing-nav";
import { Hero } from "../components/landing/hero";
import { PlatformStats } from "../components/landing/platform-stats";
import { ProblemSection } from "../components/landing/problem";
import { HowItWorks } from "../components/landing/how-it-works";
import { AiSection } from "../components/landing/ai-assessment";
import { IssueThreadSection } from "../components/landing/issue-thread";
import { AccountabilitySection } from "../components/landing/accountability";
import { SchemesSection } from "../components/landing/schemes";
import { CommunityMapSection } from "../components/landing/community-map";
import { AccountabilityLoop } from "../components/landing/accountability-loop";
import { FinalCta } from "../components/landing/final-cta";
import { SiteFooter } from "../components/landing/site-footer";

const TITLE = "LokNiti — Civic Accountability Platform";
const DESCRIPTION =
  "Report civic problems, bring communities together, and track accountability from report to resolution.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "LokNiti",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

async function getImpactSummary(): Promise<ImpactSummary | null> {
  try {
    return await publicScorecard();
  } catch {
    // The API may be unreachable in some environments (e.g. static builds) —
    // degrade to a stat-free landing page rather than showing invented figures.
    return null;
  }
}

export default async function Home() {
  const summary = await getImpactSummary();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <LandingNav />
      <div className="flex-1">
        <Hero />
        {summary ? <PlatformStats summary={summary} /> : null}
        <ProblemSection />
        <HowItWorks />
        <AiSection />
        <IssueThreadSection />
        <AccountabilitySection />
        <SchemesSection />
        <CommunityMapSection />
        <AccountabilityLoop />
        <FinalCta />
      </div>
      <SiteFooter />
    </div>
  );
}
