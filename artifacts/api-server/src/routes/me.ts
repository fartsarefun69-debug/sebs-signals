import { Router } from "express";
import { clerkClient } from "@clerk/express";
import {
  requireAuth,
  requireDeveloper,
  type AuthenticatedRequest,
} from "../middlewares/auth";
import {
  invalidateUserRoleCache,
  resolveUserRole,
  type AppRole,
} from "../lib/authRoles";

const router = Router();

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await resolveUserRole(req.userId!);
    const isDev = user.role === "developer";
    res.json({
      ...user,
      permissions: {
        canTrade: isDev,
        canManageStrategies: isDev,
        canEditWatchlist: isDev,
        canRunInsights: isDev,
        canManageUsers: isDev,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load current user profile");
    res.status(500).json({ error: "Failed to load user profile" });
  }
});

router.post("/me/password", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { password } = req.body as { password?: string };
    if (!password || typeof password !== "string" || password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters long" });
      return;
    }

    await clerkClient.users.updateUser(req.userId!, { password });
    res.json({ success: true });
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to update password");
    const clerkErrors = (err as { errors?: Array<{ longMessage?: string; message?: string }> })?.errors;
    const message =
      clerkErrors?.[0]?.longMessage ||
      clerkErrors?.[0]?.message ||
      "Failed to update password. Try a stronger password.";
    res.status(400).json({ error: message });
  }
});

router.get("/admin/users", requireDeveloper, async (req, res) => {
  try {
    const list = await clerkClient.users.getUserList({
      limit: 100,
      orderBy: "-created_at",
    });

    const users = list.data.map((u) => {
      const primaryEmail =
        u.emailAddresses.find((e) => e.id === u.primaryEmailAddressId)
          ?.emailAddress ??
        u.emailAddresses[0]?.emailAddress ??
        null;
      const meta = (u.publicMetadata ?? {}) as Record<string, unknown>;
      const role: AppRole = meta.role === "developer" ? "developer" : "standard";
      return {
        id: u.id,
        email: primaryEmail,
        firstName: u.firstName ?? null,
        lastName: u.lastName ?? null,
        role,
        createdAt: new Date(u.createdAt).toISOString(),
      };
    });

    res.json(users);
  } catch (err) {
    req.log.error({ err }, "Failed to list users");
    res.status(500).json({ error: "Failed to list users" });
  }
});

router.patch(
  "/admin/users/:userId/role",
  requireDeveloper,
  async (req: AuthenticatedRequest, res) => {
    try {
      const targetUserId = String(req.params.userId);
      const { role } = req.body as { role?: AppRole };

      if (role !== "developer" && role !== "standard") {
        res.status(400).json({ error: "Role must be 'developer' or 'standard'" });
        return;
      }

      if (targetUserId === req.userId && role !== "developer") {
        res.status(400).json({ error: "You cannot demote your own developer account" });
        return;
      }

      const targetUser = await clerkClient.users.getUser(targetUserId);
      const existingMeta = (targetUser.publicMetadata ?? {}) as Record<string, unknown>;

      await clerkClient.users.updateUserMetadata(targetUserId, {
        publicMetadata: {
          ...existingMeta,
          role,
        },
      });
      invalidateUserRoleCache(targetUserId);

      res.json({ success: true, userId: targetUserId, role });
    } catch (err) {
      req.log.error({ err }, "Failed to update user role");
      res.status(500).json({ error: "Failed to update user role" });
    }
  },
);

export default router;
