import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { resolveUserRole, type ResolvedUser } from "../lib/authRoles";

export interface AuthenticatedRequest extends Request {
  userId?: string;
  currentUser?: ResolvedUser;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const auth = getAuth(req);
  const userId =
    (auth?.sessionClaims as Record<string, unknown> | undefined)?.userId as
      | string
      | undefined || auth?.userId;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  req.userId = userId;
  next();
}

export async function requireDeveloper(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const auth = getAuth(req);
  const userId =
    (auth?.sessionClaims as Record<string, unknown> | undefined)?.userId as
      | string
      | undefined || auth?.userId;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  req.userId = userId;

  try {
    const user = await resolveUserRole(userId);
    req.currentUser = user;
    if (user.role !== "developer") {
      res.status(403).json({
        error: "Developer access required. Standard accounts are view-only for Dashboard and Markets.",
      });
      return;
    }
    next();
  } catch (err) {
    req.log.error({ err, userId }, "Failed to verify developer role");
    res.status(500).json({ error: "Failed to verify account permissions" });
  }
}
