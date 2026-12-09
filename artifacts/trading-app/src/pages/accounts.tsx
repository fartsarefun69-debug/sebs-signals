import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, User, Loader2 } from "lucide-react";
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
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const baseUrl = import.meta.env.BASE_URL || "/";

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
            Public sign-ups receive a view-only Standard account. Manage Developer access below.
          </p>
        </div>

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
