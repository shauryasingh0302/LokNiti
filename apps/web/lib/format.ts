export function titleCase(value: string): string {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const STATUS_LABELS: Record<string, string> = {
  received: "Received",
  under_review: "Under Review",
  verified: "Verified",
  matched: "Matched",
  claimed: "Claimed",
  resolved: "Resolved",
  rejected: "Rejected",
  duplicate: "Duplicate",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? titleCase(status);
}
