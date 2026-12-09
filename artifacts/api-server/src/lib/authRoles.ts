import { clerkClient } from "@clerk/express";
import { logger } from "./logger";

export type AppRole = "developer" | "standard";

export interface ResolvedUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: AppRole;
}

const DEFAULT_DEVELOPER_EMAILS = ["sebastianlucas@hotmail.co.uk"];

export function getConfiguredDeveloperEmails(): string[] {
  const raw = process.env.DEVELOPER_EMAILS;
  if (!raw || !raw.trim()) {
    return DEFAULT_DEVELOPER_EMAILS;
  }
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

interface CacheEntry {
  user: ResolvedUser;
  expiresAt: number;
}

const roleCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 30_000;

export function invalidateUserRoleCache(userId: string): void {
  roleCache.delete(userId);
}

export async function resolveUserRole(userId: string): Promise<ResolvedUser> {
  const cached = roleCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const clerkUser = await clerkClient.users.getUser(userId);
  const devEmails = getConfiguredDeveloperEmails();

  const primaryEmail =
    clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)
      ?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    null;

  const isConfiguredDeveloper = clerkUser.emailAddresses.some(
    (e) =>
      e.verification?.status === "verified" &&
      devEmails.includes(e.emailAddress.toLowerCase()),
  );

  const existingMeta = (clerkUser.publicMetadata ?? {}) as Record<string, unknown>;
  const existingRole = existingMeta.role as AppRole | undefined;

  let role: AppRole;
  if (existingRole === "developer") {
    role = "developer";
  } else if (isConfiguredDeveloper) {
    role = "developer";
    await clerkClient.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...existingMeta,
        role: "developer",
      },
    });
    logger.info({ userId, email: primaryEmail }, "Promoted configured developer account");
  } else {
    role = "standard";
    if (existingRole !== "standard") {
      await clerkClient.users.updateUserMetadata(userId, {
        publicMetadata: {
          ...existingMeta,
          role: "standard",
        },
      });
    }
  }

  const resolved: ResolvedUser = {
    id: clerkUser.id,
    email: primaryEmail,
    firstName: clerkUser.firstName ?? null,
    lastName: clerkUser.lastName ?? null,
    role,
  };

  roleCache.set(userId, {
    user: resolved,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return resolved;
}

/**
 * Idempotently ensures the configured developer email(s) have the "developer" role
 * once they have signed up, and cleans up any unused passwordless stub accounts
 * that would otherwise block normal sign-up with a password.
 */
export async function ensureDeveloperAccount(): Promise<void> {
  if (!process.env.CLERK_SECRET_KEY) {
    logger.warn("CLERK_SECRET_KEY not set; skipping developer account sync");
    return;
  }

  const devEmails = getConfiguredDeveloperEmails();
  for (const email of devEmails) {
    try {
      const existing = await clerkClient.users.getUserList({
        emailAddress: [email],
        limit: 5,
      });

      if (existing.data.length > 0) {
        const user = existing.data[0];
        const isUnusedPasswordlessStub =
          !user.passwordEnabled &&
          (user.externalAccounts?.length ?? 0) === 0 &&
          !user.lastSignInAt;

        if (isUnusedPasswordlessStub) {
          await clerkClient.users.deleteUser(user.id);
          invalidateUserRoleCache(user.id);
          logger.info(
            { userId: user.id, email },
            "Removed unused passwordless developer stub so user can sign up with their own password",
          );
          continue;
        }

        const meta = (user.publicMetadata ?? {}) as Record<string, unknown>;
        if (meta.role !== "developer") {
          await clerkClient.users.updateUserMetadata(user.id, {
            publicMetadata: {
              ...meta,
              role: "developer",
            },
          });
          invalidateUserRoleCache(user.id);
          logger.info({ userId: user.id, email }, "Updated existing developer account role");
        } else {
          logger.info({ userId: user.id, email }, "Developer account already configured");
        }
      }
    } catch (err) {
      logger.error({ err, email }, "Failed to sync developer account");
    }
  }
}
