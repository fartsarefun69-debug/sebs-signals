import { Link } from "wouter";
import { Shield, Eye, ArrowRight, Activity, BarChart2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}logo.svg`}
              alt="Sebs Signals"
              className="h-9 w-9"
            />
            <span className="font-bold tracking-[0.18em] text-sm uppercase">
              SEBS<span className="text-primary">·</span>SIGNALS
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">
                Log In
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="max-w-6xl mx-auto px-6 py-16 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-primary/30 bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase">
              <Activity className="h-3.5 w-3.5" />
              Live Alpaca Market Terminal
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Semi-Automated Stock &amp; Crypto Signals in GBP
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-xl leading-relaxed">
              Track live portfolio performance, monitor stock and crypto markets in real time, and
              manage automated trading rules with AI-powered market analysis.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/sign-in">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2">
                  Log In to Terminal
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button size="lg" variant="outline" className="border-border hover:bg-muted">
                  Create Standard Account
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded border border-border bg-card space-y-2">
              <div className="flex items-center gap-2 text-primary font-semibold text-sm uppercase tracking-wider">
                <Shield className="h-4 w-4" />
                Developer Account
              </div>
              <p className="text-sm text-muted-foreground">
                Full control over manual order execution, automated strategies, watchlist management,
                AI market insights, and user role permissions.
              </p>
            </div>

            <div className="p-5 rounded border border-border bg-card space-y-2">
              <div className="flex items-center gap-2 text-foreground font-semibold text-sm uppercase tracking-wider">
                <Eye className="h-4 w-4 text-muted-foreground" />
                Standard Account (Public Sign-Up)
              </div>
              <p className="text-sm text-muted-foreground">
                Open registration with view-only access to the live Dashboard and Markets watchlist
                in GBP. Trade execution and strategy controls remain locked to Developer accounts.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded border border-border bg-card/50 flex items-center gap-2.5 text-xs text-muted-foreground">
                <BarChart2 className="h-4 w-4 text-primary shrink-0" />
                Live Stocks &amp; Crypto
              </div>
              <div className="p-3.5 rounded border border-border bg-card/50 flex items-center gap-2.5 text-xs text-muted-foreground">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                GBP Portfolio View
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        Sebs Signals · Market Data via Alpaca
      </footer>
    </div>
  );
}
