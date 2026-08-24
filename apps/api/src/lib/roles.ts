// Ported from backend/app/schemas/auth.py's UserRole StrEnum.
export const USER_ROLES = [
  "citizen",
  "faculty",
  "student",
  "industry",
  "panchayat",
  "government",
  "admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}
