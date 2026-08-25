import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { isUserRole, type UserRole } from "../lib/roles";

// Ported from backend/app/core/security.py's get_current_user/require_roles,
// against better-auth's cookie session instead of a Supabase bearer token.
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  district: string | null;
  institution: string | null;
  phone: string | null;
}

function toAuthenticatedUser(sessionUser: {
  id: string;
  email: string;
  name: string;
  role?: string | null;
  district?: string | null;
  institution?: string | null;
  phone?: string | null;
}): AuthenticatedUser {
  const role = sessionUser.role && isUserRole(sessionUser.role) ? sessionUser.role : "citizen";
  return {
    id: sessionUser.id,
    email: sessionUser.email,
    name: sessionUser.name,
    role,
    district: sessionUser.district ?? null,
    institution: sessionUser.institution ?? null,
    phone: sessionUser.phone ?? null,
  };
}

// Resolves the better-auth session for a request without rejecting it —
// useful for routes that behave differently for anonymous vs signed-in users.
export async function getRequestUser(req: Request): Promise<AuthenticatedUser | null> {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) return null;
  return toAuthenticatedUser(session.user);
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await getRequestUser(req);
  if (!user) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  req.user = user;
  next();
}

export function requireRoles(...allowed: UserRole[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user ?? (await getRequestUser(req));
    if (!user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (!allowed.includes(user.role)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
    req.user = user;
    next();
  };
}
