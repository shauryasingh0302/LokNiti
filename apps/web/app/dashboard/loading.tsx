import { Skeleton } from "@repo/ui/components/skeleton";

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="mt-2 h-4 w-96" />

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-sm border border-border p-5">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="rounded-sm border border-border p-5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-4 h-24 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
