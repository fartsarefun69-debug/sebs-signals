import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  PieChart,
  Activity,
  RefreshCw,
  BarChart2,
  Sparkles,
  Users,
  LogOut,
  Shield,
  Eye,
} from "lucide-react";
import { useClerk, useUser } from "@clerk/react";
import { cn } from "@/lib/utils";
import { useMe } from "@/hooks/use-me";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Sidebar() {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { me, isDeveloper } = useMe();

  const allLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, devOnly: false },
    { href: "/markets", label: "Markets", icon: BarChart2, devOnly: false },
    { href: "/positions", label: "Positions", icon: PieChart, devOnly: true },
    { href: "/strategies", label: "Strategies", icon: Activity, devOnly: true },
    { href: "/trades", label: "Trades", icon: RefreshCw, devOnly: true },
    { href: "/insights", label: "AI Insights", icon: Sparkles, highlight: true, devOnly: true },
    { href: "/accounts", label: "Accounts", icon: Users, devOnly: true },
  ];

  const links = allLinks.filter((l) => !l.devOnly || isDeveloper);
  const email = me?.email ?? user?.primaryEmailAddress?.emailAddress ?? "";

  return (
    <aside className="w-64 border-r border-border bg-card flex flex-col h-[100dvh] shrink-0 sticky top-0">
      <div className="p-4 border-b border-border flex justify-center">
        <Link href="/dashboard">
          <img
            src={`${import.meta.env.BASE_URL}logo-ai.png`}
            alt="Sebs Signals"
            className="h-24 w-24 object-contain"
          />
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {links.map((link) => {
          const isActive =
            location === link.href ||
            (link.href !== "/dashboard" && location.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-colors font-medium text-sm",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <link.icon
                className={cn(
                  "h-4 w-4",
                  isActive
                    ? "text-primary"
                    : link.highlight
                      ? "text-primary/70"
                      : "opacity-70",
                )}
              />
              {link.label}
              {link.highlight && !isActive && (
                <span className="ml-auto text-[9px] font-bold tracking-wider text-primary/80 bg-primary/10 px-1.5 py-0.5 rounded">
                  AI
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border space-y-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            {isDeveloper ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/30">
                <Shield className="h-3 w-3" />
                Developer
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                <Eye className="h-3 w-3" />
                Standard · View Only
              </span>
            )}
          </div>
          {email && (
            <p className="text-xs text-foreground/80 truncate" title={email}>
              {email}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => signOut({ redirectUrl: basePath || "/" })}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border border-border"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </button>
      </div>
    </aside>
  );
}
