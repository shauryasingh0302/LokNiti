"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Button } from "@repo/ui/components/button";
import { Gavel, Award, ArrowLeft, ShieldCheck, Shield, ShieldAlert, BarChart3 } from "lucide-react";
import { listProjects, listChallenges, publicScorecard, type Challenge, type Project, type ImpactSummary } from "../../lib/api";
import { titleCase } from "../../lib/format";

interface ScorecardRow {
  rank: number;
  name: string;
  issues: number;
  resolved: number;
  rate: number;
  avgResponse: number;
  score: number;
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [summary, setSummary] = useState<ImpactSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listProjects(), listChallenges(), publicScorecard()])
      .then(([projectsData, challengesData, summaryData]) => {
        setProjects(projectsData);
        setChallenges(challengesData);
        setSummary(summaryData);
      })
      .catch(() => {
        setError("Unable to load the public scorecard right now.");
      })
      .finally(() => setLoading(false));
  }, []);

  const challengesMap = useMemo(() => {
    const map = new Map<string, Challenge>();
    for (const c of challenges) {
      map.set(c.id, c);
    }
    return map;
  }, [challenges]);

  // Generate Leaderboard
  const leaderboard = useMemo(() => {
    const map = new Map<string, Omit<ScorecardRow, "rank" | "score">>();

    for (const p of projects) {
      const authName = p.institution || "Unknown Authority";
      const challenge = challengesMap.get(p.challenge_id);
      
      let record = map.get(authName);
      if (!record) {
        record = {
          name: authName,
          issues: 0,
          resolved: 0,
          rate: 0,
          avgResponse: 0,
        };
        map.set(authName, record);
      }

      record.issues += 1;
      const isResolved = p.stage === "completed" || p.deployment_verified;
      if (isResolved) {
        record.resolved += 1;
      }

      if (isResolved && p.created_at && p.updated_at) {
        const start = new Date(p.created_at).getTime();
        const end = new Date(p.updated_at).getTime();
        const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
        record.avgResponse = Math.round(
          (record.avgResponse * (record.resolved - 1) + days) / record.resolved
        );
      }
    }

    const rows: ScorecardRow[] = [];
    map.forEach((val, key) => {
      const rate = val.issues > 0 ? Math.round((val.resolved / val.issues) * 100) : 0;
      const responseFactor = Math.max(0, 100 - Math.min(val.avgResponse, 30) * 3.3);
      const score = Math.round(rate * 0.7 + responseFactor * 0.3);
      
      rows.push({
        rank: 0,
        name: key,
        issues: val.issues,
        resolved: val.resolved,
        rate,
        avgResponse: val.avgResponse,
        score,
      });
    });

    rows.sort((a, b) => b.score - a.score || b.rate - a.rate);
    return rows.map((r, idx) => ({ ...r, rank: idx + 1 }));
  }, [projects, challengesMap]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="size-8 text-slate-400" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12 text-sm text-red-600">
        {error || "Unable to load public scorecard right now."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between border-b pb-5 mb-8">
        <div>
          <Link href="/workspace" className="text-sm text-slate-500 hover:underline flex items-center gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 mt-2">Public Impact Scorecard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time, aggregated data across every reported issue and resolving authority.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Issues Reported" value={summary.challenges_reported} />
        <StatCard label="Verified Resolutions" value={summary.verified_solutions} />
        <StatCard label="Escalated Issues" value={summary.active_student_teams} />
        <StatCard label="Resolution Rate" value={`${summary.resolution_rate}%`} />
      </div>

      <div className="mt-4">
        <StatCard
          label="Resolution Budget Mapped"
          value={`₹${summary.funds_pledged.toLocaleString("en-IN")}`}
        />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <BreakdownCard title="Issues by Category" data={summary.challenges_by_domain} />
        <BreakdownCard title="Escalations by Stage" data={summary.projects_by_stage} />
      </div>

      <div className="mt-10 border-t pt-8">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-indigo-600" /> Public Accountability Leaderboard
        </h2>

        {leaderboard.length === 0 ? (
          <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-sm border">
            No authorities ranked yet. Submit issues to track regional performance.
          </p>
        ) : (
          <div className="border rounded-sm overflow-hidden bg-white mt-3">
            <table className="w-full text-sm text-left text-slate-500">
              <thead className="text-xs uppercase bg-slate-50 border-b text-slate-700 font-bold">
                <tr>
                  <th scope="col" className="px-4 py-3 text-center">Rank</th>
                  <th scope="col" className="px-4 py-3">Authority / Department</th>
                  <th scope="col" className="px-4 py-3 text-center">Issues</th>
                  <th scope="col" className="px-4 py-3 text-center">Resolved</th>
                  <th scope="col" className="px-4 py-3 text-center">Rep. Score</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-900">
                {leaderboard.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-center font-bold text-slate-500">
                      {row.rank}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-950 flex items-center gap-1.5">
                      <Gavel className="h-3.5 w-3.5 text-slate-400" />
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-center">{row.issues}</td>
                    <td className="px-4 py-3 text-center text-green-600 font-medium">{row.resolved}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1 font-bold">
                        {row.score >= 80 ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
                        ) : row.score >= 50 ? (
                          <Shield className="h-3.5 w-3.5 text-amber-600" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                        )}
                        <span className={
                          row.score >= 80 ? "text-green-600" : row.score >= 50 ? "text-amber-600" : "text-red-500"
                        }>
                          {row.score}/100
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="rounded-sm border-slate-200 p-5 shadow-none bg-white">
      <div className="text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-slate-500">{label}</div>
    </Card>
  );
}

function BreakdownCard({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  return (
    <Card className="rounded-sm border-slate-200 p-5 shadow-none bg-white">
      <h2 className="font-semibold text-sm uppercase tracking-wider text-slate-500 mb-3">{title}</h2>
      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center text-slate-400">
          <BarChart3 className="h-6 w-6 opacity-40 mb-1" />
          <span className="text-xs">No data yet.</span>
        </div>
      ) : (
        <ul className="space-y-2">
          {entries.map(([key, count]) => (
            <li key={key} className="flex items-center justify-between text-sm">
              <span className="text-slate-700">{titleCase(key)}</span>
              <span className="font-semibold text-slate-900">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
