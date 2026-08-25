"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Input } from "@repo/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Gavel, Search, CheckCircle2, TrendingUp, Clock } from "lucide-react";
import { listProjects, listChallenges, type Challenge, type Project } from "../../../lib/api";
import { titleCase } from "../../../lib/format";

interface AuthorityRecord {
  name: string;
  received: number;
  resolved: number;
  resolutionRate: number;
  avgResponseDays: number;
  departments: Set<string>;
  districts: Set<string>;
}

export default function AuthoritiesPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [sortBy, setSortBy] = useState("resolution");

  useEffect(() => {
    Promise.all([listProjects(), listChallenges()])
      .then(([projectsData, challengesData]) => {
        setProjects(projectsData);
        setChallenges(challengesData);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Map challenge ID to challenge details for fast lookup
  const challengesMap = useMemo(() => {
    const map = new Map<string, Challenge>();
    for (const c of challenges) {
      map.set(c.id, c);
    }
    return map;
  }, [challenges]);

  // Aggregate project data by institution (Authority)
  const authorities = useMemo(() => {
    const map = new Map<string, AuthorityRecord>();

    for (const p of projects) {
      const authName = p.institution || "Unknown Authority";
      const challenge = challengesMap.get(p.challenge_id);
      
      let record = map.get(authName);
      if (!record) {
        record = {
          name: authName,
          received: 0,
          resolved: 0,
          resolutionRate: 0,
          avgResponseDays: 0,
          departments: new Set<string>(),
          districts: new Set<string>(),
        };
        map.set(authName, record);
      }

      record.received += 1;
      
      const isResolved = p.stage === "completed" || p.deployment_verified;
      if (isResolved) {
        record.resolved += 1;
      }

      if (challenge) {
        record.departments.add(challenge.analysis.domain);
        record.districts.add(challenge.location.district);
      }

      // Calculate simple response time if resolved (diff between created_at and updated_at)
      if (isResolved && p.created_at && p.updated_at) {
        const start = new Date(p.created_at).getTime();
        const end = new Date(p.updated_at).getTime();
        const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
        // Running average
        record.avgResponseDays = Math.round(
          (record.avgResponseDays * (record.resolved - 1) + days) / record.resolved
        );
      }
    }

    // Finalize rates and convert map to array
    const list: AuthorityRecord[] = [];
    map.forEach((value) => {
      value.resolutionRate = value.received > 0 ? Math.round((value.resolved / value.received) * 100) : 0;
      list.push(value);
    });

    return list;
  }, [projects, challengesMap]);

  // Filter and Sort authorities list
  const filteredAuthorities = useMemo(() => {
    let list = [...authorities];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(q));
    }

    // District filter
    if (districtFilter.trim()) {
      const q = districtFilter.toLowerCase();
      list = list.filter((a) =>
        Array.from(a.districts).some((d) => d.toLowerCase().includes(q))
      );
    }

    // Sort
    list.sort((a, b) => {
      if (sortBy === "resolution") {
        return b.resolutionRate - a.resolutionRate || b.resolved - a.resolved;
      }
      if (sortBy === "received") {
        return b.received - a.received;
      }
      if (sortBy === "resolved") {
        return b.resolved - a.resolved;
      }
      return 0;
    });

    return list;
  }, [authorities, searchQuery, districtFilter, sortBy]);

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Responsible Authorities</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse public institutions and analyze their civic issue response performance.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search authority..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 rounded-sm"
          />
        </div>
        <div className="max-w-xs flex-1">
          <Input
            placeholder="Filter by district..."
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="rounded-sm"
          />
        </div>
        <div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="rounded-sm w-44">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="resolution">Resolution Rate</SelectItem>
              <SelectItem value="received">Issues Claimed</SelectItem>
              <SelectItem value="resolved">Issues Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6 text-slate-400" />
        </div>
      ) : filteredAuthorities.length === 0 ? (
        <Card className="rounded-sm border-dashed border-2 p-8 text-center">
          <Gavel className="mx-auto h-8 w-8 text-muted-foreground opacity-50" />
          <h3 className="mt-2 font-medium">No authorities found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            No authorities match your search criteria.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredAuthorities.map((auth) => (
            <Card key={auth.name} className="rounded-sm border border-slate-200 p-5 shadow-none flex flex-col justify-between bg-white">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg flex items-center gap-1.5 border-b pb-2 mb-3">
                  <Gavel className="h-5 w-5 text-indigo-600 shrink-0" /> {auth.name}
                </h3>
                
                <div className="grid grid-cols-3 gap-2 text-center py-2 mb-4 bg-slate-50 rounded-sm border">
                  <div>
                    <div className="text-xl font-bold text-slate-900">{auth.received}</div>
                    <div className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider">Claimed</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-green-600">{auth.resolved}</div>
                    <div className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider">Resolved</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-indigo-600">{auth.resolutionRate}%</div>
                    <div className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider font-mono">Rate</div>
                  </div>
                </div>

                <div className="text-sm space-y-2 text-slate-700">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                    <span>
                      <strong className="font-medium text-slate-800">Jurisdiction:</strong>{" "}
                      {auth.districts.size > 0 ? Array.from(auth.districts).join(", ") : "Not Specified"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>
                      <strong className="font-medium text-slate-800">Departments:</strong>{" "}
                      {auth.departments.size > 0
                        ? Array.from(auth.departments).map(titleCase).join(", ")
                        : "General Services"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500 shrink-0" />
                    <span>
                      <strong className="font-medium text-slate-800">Avg Resolution Time:</strong>{" "}
                      {auth.avgResponseDays > 0 ? `${auth.avgResponseDays} days` : "Under 24 hours"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4 mt-4 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 uppercase tracking-wider">
                  Reputation Grade:{" "}
                  <span className={`font-bold ${
                    auth.resolutionRate >= 80 ? "text-green-600" : auth.resolutionRate >= 50 ? "text-amber-600" : "text-red-500"
                  }`}>
                    {auth.resolutionRate >= 90 ? "A+" : auth.resolutionRate >= 85 ? "A" : auth.resolutionRate >= 75 ? "B+" : auth.resolutionRate >= 50 ? "B" : "C"}
                  </span>
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
