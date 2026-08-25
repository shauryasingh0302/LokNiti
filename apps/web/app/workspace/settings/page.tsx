"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Spinner } from "@repo/ui/components/spinner";
import { toast } from "sonner";
import { Settings, Shield, User } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    } else if (session) {
      setName(session.user.name || "");
    }
  }, [isPending, session, router]);

  async function handleUpdateName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    
    try {
      await authClient.updateUser({
        name: name.trim(),
      });
      toast.success("Profile updated successfully!");
    } catch {
      toast.error("Failed to update profile.");
    } finally {
      setSubmitting(false);
    }
  }

  if (isPending || !session) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="size-8 text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Account Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure your personal details, and account preferences.
        </p>
      </div>

      <div className="max-w-2xl grid grid-cols-1 gap-6">
        <Card className="rounded-sm border border-slate-200 p-6 shadow-none bg-white">
          <h2 className="font-semibold text-lg text-slate-900 border-b pb-3 mb-4 flex items-center gap-1.5">
            <User className="h-5 w-5 text-indigo-600" /> Public Profile Details
          </h2>
          
          <form onSubmit={handleUpdateName} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Display Name</label>
              <Input
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={submitting}
                className="rounded-sm"
              />
            </div>
            
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={submitting || name.trim() === session.user.name}
                className="rounded-sm bg-black text-white"
              >
                {submitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="rounded-sm border border-slate-200 p-6 shadow-none bg-white opacity-90">
          <h2 className="font-semibold text-lg text-slate-900 border-b pb-3 mb-4 flex items-center gap-1.5">
            <Shield className="h-5 w-5 text-indigo-600" /> Platform Role & Security
          </h2>
          <div className="text-sm space-y-3 text-slate-600">
            <p>
              <span className="font-semibold text-slate-800">Assigned Role:</span>{" "}
              <span className="capitalize">{(session.user as { role?: string }).role || "citizen"}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Your role dictates permission scopes across reports, review queues, and verification capabilities. If you require official panchayat, faculty, or government access, please contact the platform administrator.
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}
