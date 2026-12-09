import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, User, Loader2, KeyRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMe, type AppRole } from "@/hooks/use-me";

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: AppRole;
  createdAt: string;
}

export default function AccountsPage() {
  const { me } = useMe();
  const { user: clerkUser } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const baseUrl = import.meta.env.BASE_URL || "/";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { data: users, isLoading } = useQuery<AdminUser[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const res = await fetch(`${baseUrl}api/admin/users`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load accounts");
      return res.json() as Promise<AdminUser[]>;
    },
  });

  const setPasswordMutation = useMutation({
    mutationFn: async (password: string) => {
      const res = await fetch(`${baseUrl}api/me/password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to save password" }));
        throw new Error(err.error || "Failed to save password");
      }
      return res.json();
    },
    onSuccess: async () => {
      setNewPassword("");
      setConfirmPassword("");
      await clerkUser?.reload();
      toast({
        title: "Password saved",
        description: "You can now sign in with your email and password on web and Android.",
      });
    },
    onError: (err: Error) => {
      toast({ title: "Password update failed", description: err.message, variant: "destructive" });
    },
  });

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({
        title: "Password too short",
        description: "Use at least 8 characters.",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Re-enter the same password in both fields.",
        variant: "destructive",
      });
      return;
    }
    setPasswordMutation.mutate(newPassword);
  };

  const updateRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const res = await fetch(`${baseUrl}api/admin/users/${userId}/role`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to update role" }));
        throw new Error(err.error || "Failed to update role");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Role updated", description: "Account permissions have been updated." });
    },
    onError: (err: Error) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Accounts &amp; Roles</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your login password and user permissions across Sebs Signals.
          </p>
        </div>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              {clerkUser?.passwordEnabled ? "Change Your Password" : "Set a Password for Your Account"}
            </CardTitle>
            <CardDescription>
              {clerkUser?.passwordEnabled
                ? "Update the password used for signing in on web and the Android app."
                : "Your account currently signs in via email code. Set a password below to sign in with email and password on web and Android."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="grid gap-4 sm:grid-cols-2 max-w-2xl">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={setPasswordMutation.isPending || !newPassword || !confirmPassword}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {setPasswordMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : clerkUser?.passwordEnabled ? (
                    "Update Password"
                  ) : (
                    "Save Password"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base">Registered Users</CardTitle>
            <CardDescription>
              Developer accounts have full trading, strategy, and AI insights access. Standard accounts have view-only access to Dashboard and Markets.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading accounts...
              </div>
            ) : !users || users.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No accounts found.</p>
            ) : (
              <div className="divide-y divide-border">
                {users.map((u) => {
                  const isSelf = u.id === me?.id;
                  const isDev = u.role === "developer";
                  const fullName = [u.firstName, u.lastName].filter(Boolean).join(" ") || "Unnamed User";
                  return (
                    <div key={u.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm truncate">{u.email ?? u.id}</span>
                          {isDev ? (
                            <Badge className="bg-primary/15 text-primary border border-primary/30 text-[10px] uppercase tracking-wider">
                              <Shield className="h-3 w-3 mr-1" />
                              Developer
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
                              <User className="h-3 w-3 mr-1" />
                              Standard
                            </Badge>
                          )}
                          {isSelf && (
                            <span className="text-xs text-muted-foreground">(You)</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {fullName} · Joined {new Date(u.createdAt).toLocaleDateString("en-GB")}
                        </p>
                      </div>

                      {!isSelf && (
                        <Button
                          size="sm"
                          variant={isDev ? "outline" : "default"}
                          disabled={updateRole.isPending}
                          onClick={() =>
                            updateRole.mutate({
                              userId: u.id,
                              role: isDev ? "standard" : "developer",
                            })
                          }
                        >
                          {isDev ? "Set Standard" : "Make Developer"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
