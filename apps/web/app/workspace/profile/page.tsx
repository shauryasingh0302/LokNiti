"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Button } from "@repo/ui/components/button";
import { User, Phone, MapPin, Building, Shield, Award, ClipboardCheck } from "lucide-react";
import { listChallenges, type Challenge } from "../../../lib/api";
import Link from "next/link";

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (!session) return;
    listChallenges()
      .then(setChallenges)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session]);

  const user = session?.user;
  const userPhone = (user as { phone?: string } | undefined)?.phone || "";
  const userName = user?.name || "";
  const userRole = (user as { role?: string } | undefined)?.role || "citizen";
  const userDistrict = (user as { district?: string } | undefined)?.district || "";
  const userInstitution = (user as { institution?: string } | undefined)?.institution || "";

  // Count reports
  const myReports = useMemo(() => {
    if (!user) return [];
    return challenges.filter((c) => {
      const matchPhone = userPhone && c.reporter_phone === userPhone;
      const matchName = userName && c.reporter_name && c.reporter_name.toLowerCase() === userName.toLowerCase();
      return matchPhone || matchName;
    });
  }, [challenges, user, userPhone, userName]);

  // Reputation grading
  const reputationGrade = useMemo(() => {
    const count = myReports.length;
    if (count >= 10) return { title: "Community Pillar", color: "bg-indigo-600 text-white" };
    if (count >= 5) return { title: "Civic Champion", color: "bg-purple-600 text-white" };
    if (count >= 2) return { title: "Active Citizen", color: "bg-green-600 text-white" };
    if (count === 1) return { title: "Community Contributor", color: "bg-blue-600 text-white" };
    return { title: "Observer", color: "bg-slate-500 text-white" };
  }, [myReports]);

  if (isPending || !session || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="size-8 text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Citizen Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View your contributions, reputation grade, and account details.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Card */}
        <Card className="rounded-sm border border-slate-200 p-6 shadow-none bg-white flex flex-col items-center text-center">
          <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
            <User className="h-10 w-10 text-slate-500" />
          </div>
          <h2 className="font-semibold text-xl text-slate-900 mt-4">{user.name}</h2>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <Badge className={`mt-3 font-semibold uppercase tracking-wider text-[10px] rounded-sm py-1 px-3 ${reputationGrade.color}`}>
            <Award className="h-3 w-3 mr-1" /> {reputationGrade.title}
          </Badge>
          
          <Button asChild variant="outline" size="sm" className="mt-6 w-full rounded-sm">
            <Link href="/workspace/settings">Edit Settings</Link>
          </Button>
        </Card>

        {/* Profile Details */}
        <Card className="rounded-sm border border-slate-200 p-6 shadow-none bg-white md:col-span-2">
          <h3 className="font-semibold text-lg text-slate-900 border-b pb-3 mb-4 flex items-center gap-1.5">
            <Shield className="h-5 w-5 text-indigo-600" /> Account Metadata
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Role Type</span>
              <div className="flex items-center gap-2 font-medium text-slate-950 capitalize">
                <Shield className="h-4 w-4 text-slate-400" /> {userRole}
              </div>
            </div>
            
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Mobile Number</span>
              <div className="flex items-center gap-2 font-medium text-slate-950">
                <Phone className="h-4 w-4 text-slate-400" /> {userPhone || "Not Configured"}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Home District</span>
              <div className="flex items-center gap-2 font-medium text-slate-950">
                <MapPin className="h-4 w-4 text-slate-400" /> {userDistrict || "Not Configured"}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Associated Institution</span>
              <div className="flex items-center gap-2 font-medium text-slate-950">
                <Building className="h-4 w-4 text-slate-400" /> {userInstitution || "Not Configured"}
              </div>
            </div>
          </div>

          <div className="mt-8 border-t pt-6">
            <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
              <ClipboardCheck className="h-5 w-5 text-green-600" /> Contribution Statistics
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border rounded-sm">
                <div className="text-2xl font-bold text-slate-900">{myReports.length}</div>
                <div className="text-xs text-slate-500 mt-0.5">Civic Issues Reported</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-sm">
                <div className="text-2xl font-bold text-green-600">
                  {myReports.filter((c) => c.status === "resolved").length}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">Reported Issues Resolved</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
