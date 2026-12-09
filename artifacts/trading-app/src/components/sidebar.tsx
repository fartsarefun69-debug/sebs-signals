import { Link, useLocation } from "wouter";
import { LayoutDashboard, PieChart, Activity, RefreshCw, BarChart2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/positions", label: "Positions", icon: PieChart },
    { href: "/strategies", label: "Strategies", icon: Activity },
    { href: "/trades", label: "Trades", icon: RefreshCw },
    { href: "/markets", label: "Markets", icon: BarChart2 },
    { href: "/insights", label: "AI Insights", icon: Sparkles, highlight: true },
  ];

  return (
    <aside className="w-64 border-r border-border bg-card flex flex-col h-[100dvh] shrink-0 sticky top-0">
      <div className="p-4 border-b border-border flex justify-center">
        <Link href="/">
          <img
            src="/logo-ai.png"
            alt="Sebs Signals"
            className="h-28 w-28 object-contain"
          />
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {links.map((link) => {
          const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-colors font-medium text-sm",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <link.icon className={cn("h-4 w-4", isActive ? "text-primary" : (link as { highlight?: boolean }).highlight ? "text-primary/70" : "opacity-70")} />
              {link.label}
              {(link as { highlight?: boolean }).highlight && !isActive && (
                <span className="ml-auto text-[9px] font-bold tracking-wider text-primary/80 bg-primary/10 px-1.5 py-0.5 rounded">AI</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border text-xs text-muted-foreground/70">
        <p>Market Data via Alpaca</p>
        <p>System Online</p>
      </div>
    </aside>
  );
}
