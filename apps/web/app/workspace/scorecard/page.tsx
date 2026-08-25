"use client";

import { useEffect, useState, useMemo } from "react";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Gavel, Award, ArrowUpRight, Shield, ShieldCheck, ShieldAlert } from "lucide-react";
import { listProjects, listChallenges, publicScorecard, type Challenge, type Project, type ImpactSummary } from "../../../lib/api";
import { titleCase } from "../../../lib/format";

interface ScorecardRow {
  rank: number;
  name: string;
  issues: number;
  resolved: number;
  rate: number;
  avgResponse: number;
  score: number;
}

export default function ScorecardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [summary, setSummary] = useState<ImpactSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listProjects(), listChallenges(), publicScorecard()])
      .then(([projectsData, challengesData, summaryData]) => {
        setProjects(projectsData);
        setChallenges(challengesData);
        setSummary(summaryData);
      })
      .catch(() => {})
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
      // Reputation Score formula: Rate * 0.7 + (100 - min(avgResponse, 30)*3) * 0.3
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

    // Sort by reputation score desc
    rows.sort((a, b) => b.score - a.score || b.rate - a.rate);
    
    // Assign ranks
    return rows.map((r, idx) => ({ ...r, rank: idx + 1 }));
  }, [projects, challengesMap]);

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Public Accountability Leaderboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Public grading of government authorities and regional departments based on resolution performance.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6 text-slate-400" />
        </div>
      ) : (
        <>
          {summary && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Card className="rounded-sm border-border p-5 shadow-none">
                <div className="text-2xl font-semibold tracking-tight">{summary.challenges_reported}</div>
                <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">Total Issues Reported</div>
              </Card>
              <Card className="rounded-sm border-border p-5 shadow-none">
                <div className="text-2xl font-semibold tracking-tight text-green-600">{summary.verified_solutions}</div>
                <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">Verified Resolutions</div>
              </Card>
              <Card className="rounded-sm border-border p-5 shadow-none">
                <div className="text-2xl font-semibold tracking-tight text-indigo-600">{summary.resolution_rate}%</div>
                <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">Resolution Rate</div>
              </Card>
              <Card className="rounded-sm border-border p-5 shadow-none">
                <div className="text-2xl font-semibold tracking-tight">₹{summary.funds_pledged.toLocaleString("en-IN")}</div>
                <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">Resolution Budget Mapped</div>
              </Card>
            </div>
          )}

          <div className="mt-4">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 mb-3 flex items-center gap-1.5">
              <Award className="h-5 w-5 text-indigo-600" /> Top Performing Authorities
            </h2>
            
            {leaderboard.length === 0 ? (
              <Card className="rounded-sm p-6 text-center text-sm text-muted-foreground border-dashed border-2">
                No active authorities ranked yet. Submit and escalate civic issues.
              </Card>
            ) : (
              <div className="border rounded-sm overflow-hidden bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-slate-500">
                    <thead className="text-xs uppercase bg-slate-50 border-b text-slate-700 font-bold">
                      <tr>
                        <th scope="col" className="px-6 py-3 w-16 text-center">Rank</th>
                        <th scope="col" className="px-6 py-3">Authority / Department</th>
                        <th scope="col" className="px-6 py-3 text-center">Issues</th>
                        <th scope="col" className="px-6 py-3 text-center">Resolved</th>
                        <th scope="col" className="px-6 py-3 text-center">Res. Rate</th>
                        <th scope="col" className="px-6 py-3 text-center">Avg Response</th>
                        <th scope="col" className="px-6 py-3 text-center w-36">Reputation Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-slate-900">
                      {leaderboard.map((row) => (
                        <tr key={row.name} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4 text-center font-bold text-slate-500">
                            {row.rank === 1 ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-800 text-xs">
                                🥇
                              </span>
                            ) : row.rank === 2 ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-800 text-xs">
                                🥈
                              </span>
                            ) : row.rank === 3 ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-amber-900 text-xs">
                                🥉
                              </span>
                            ) : (
                              row.rank
                            )}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-900 flex items-center gap-2">
                            <Gavel className="h-4 w-4 text-slate-400" />
                            {row.name}
                          </td>
                          <td className="px-6 py-4 text-center font-medium">{row.issues}</td>
                          <td className="px-6 py-4 text-center text-green-600 font-medium">{row.resolved}</td>
                          <td className="px-6 py-4 text-center font-semibold text-indigo-600">{row.rate}%</td>
                          <td className="px-6 py-4 text-center text-slate-600 font-medium">
                            {row.avgResponse > 0 ? `${row.avgResponse} days` : "< 24 hours"}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-1.5 font-bold">
                              {row.score >= 80 ? (
                                <ShieldCheck className="h-4 w-4 text-green-600" />
                              ) : row.score >= 50 ? (
                                <Shield className="h-4 w-4 text-amber-600" />
                              ) : (
                                <ShieldAlert className="h-4 w-4 text-red-600" />
                              )}
                              <span className={
                                row.score >= 80 ? "text-green-600" : row.score >= 50 ? "text-amber-600" : "text-red-500"
                              }>
                                {row.score} / 100
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
}
