"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Spinner } from "@repo/ui/components/spinner";
import { Button } from "@repo/ui/components/button";
import { Badge } from "@repo/ui/components/badge";
import { toast } from "sonner";
import { Bell, CheckCheck } from "lucide-react";
import { ApiError, myNotifications, readNotification, type NotificationItem } from "../../../lib/api";
import { formatDate } from "../../../lib/format";

export default function NotificationsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  const fetchNotifications = () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    myNotifications()
      .then(setNotifications)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load notifications"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, [session]);

  async function handleMarkRead(id: string) {
    try {
      const updated = await readNotification(id);
      setNotifications((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      toast.success("Notification marked as read");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to mark notification as read");
    }
  }

  async function handleMarkAllRead() {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    
    setLoading(true);
    try {
      await Promise.all(unread.map((n) => readNotification(n.id)));
      toast.success("All notifications marked as read");
      fetchNotifications();
    } catch {
      toast.error("Failed to mark all as read");
      setLoading(false);
    }
  }

  if (isPending || !session) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="size-8 text-muted-foreground" />
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Stay updated on authority responses, comment replies, and resolution reports.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            onClick={handleMarkAllRead}
            variant="outline"
            size="sm"
            className="rounded-sm flex items-center gap-1.5"
          >
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6 text-slate-400" />
        </div>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : notifications.length === 0 ? (
        <Card className="rounded-sm border-dashed border-2 border-border p-12 text-center max-w-xl mx-auto mt-6">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
          <h3 className="mt-3 font-semibold text-lg">All caught up!</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            You don't have any notifications right now.
          </p>
        </Card>
      ) : (
        <div className="space-y-2 max-w-2xl">
          {notifications.map((n) => (
            <Card
              key={n.id}
              onClick={() => handleMarkRead(n.id)}
              className={`rounded-sm border border-border p-4 shadow-none flex items-start justify-between gap-4 transition hover:bg-slate-50 cursor-pointer ${
                n.read ? "opacity-60 bg-slate-50/30" : "border-l-4 border-l-black"
              }`}
            >
              <div>
                <h3 className="font-semibold text-slate-900 text-sm">{n.title}</h3>
                <p className="text-xs text-slate-600 mt-1">{n.body}</p>
                <span className="text-[10px] text-muted-foreground mt-2 block">
                  {formatDate(n.created_at)}
                </span>
              </div>
              {!n.read && (
                <Badge className="bg-black text-white shrink-0 text-[10px] rounded-sm py-0.5">
                  New
                </Badge>
              )}
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
