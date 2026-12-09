import { useState } from "react";
import { Layout } from "@/components/layout";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, RefreshCw, TrendingUp, TrendingDown, Minus, AlertTriangle, Clock, Target, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatGbp, toGbp, getRate } from "@/lib/currency";

type Action = "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL";
type Risk = "low" | "medium" | "high";
type Category = "all" | "stocks" | "crypto";

interface Pick {
  symbol: string;
  name: string;
  assetType: "stock" | "crypto";
  action: Action;
  confidence: number;
  riskLevel: Risk;
  currentPrice: number;
  targetLow: number;
  targetHigh: number;
  timeHorizon: string;
  reasoning: string;
  keyFactors: string[];
}

interface InsightsResponse {
  picks: Pick[];
  marketSummary: string;
  topOpportunity: string;
  generatedAt: string;
  error?: string;
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchInsights(category: Category): Promise<InsightsResponse> {
  const res = await fetch(`${BASE}/api/insights?category=${category}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? "Failed to fetch insights");
  }
  return res.json();
}

const ACTION_CONFIG: Record<Action, { label: string; color: string; icon: React.ReactNode }> = {
  "STRONG BUY":  { label: "Strong Buy",  color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30", icon: <TrendingUp className="h-3.5 w-3.5" /> },
  "BUY":         { label: "Buy",         color: "text-green-400 bg-green-400/10 border-green-400/30",       icon: <TrendingUp className="h-3.5 w-3.5" /> },
  "HOLD":        { label: "Hold",        color: "text-amber-400 bg-amber-400/10 border-amber-400/30",       icon: <Minus className="h-3.5 w-3.5" /> },
  "SELL":        { label: "Sell",        color: "text-red-400 bg-red-400/10 border-red-400/30",             icon: <TrendingDown className="h-3.5 w-3.5" /> },
  "STRONG SELL": { label: "Strong Sell", color: "text-rose-500 bg-rose-500/10 border-rose-500/30",          icon: <TrendingDown className="h-3.5 w-3.5" /> },
};

const RISK_CONFIG: Record<Risk, { label: string; color: string }> = {
  low:    { label: "Low Risk",    color: "text-green-400 bg-green-400/10" },
  medium: { label: "Med Risk",    color: "text-amber-400 bg-amber-400/10" },
  high:   { label: "High Risk",   color: "text-red-400 bg-red-400/10" },
};

function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 75 ? "bg-emerald-500" : value >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs font-mono text-muted-foreground w-8 text-right">{value}%</span>
    </div>
  );
}

function PickCard({ pick, isTop }: { pick: Pick; isTop: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const action = ACTION_CONFIG[pick.action] ?? ACTION_CONFIG["HOLD"];
  const risk = RISK_CONFIG[pick.riskLevel] ?? RISK_CONFIG["medium"];
  const upside = pick.currentPrice > 0
    ? (((pick.targetHigh - pick.currentPrice) / pick.currentPrice) * 100).toFixed(1)
    : "0.0";
  const gbpPrice = toGbp(pick.currentPrice);
  const gbpLow = toGbp(pick.targetLow);
  const gbpHigh = toGbp(pick.targetHigh);

  return (
    <div className={cn(
      "rounded-lg border bg-card transition-all duration-200",
      isTop ? "border-primary/50 ring-1 ring-primary/20" : "border-border",
    )}>
      {isTop && (
        <div className="flex items-center gap-1.5 px-4 py-1.5 bg-primary/10 border-b border-primary/20 rounded-t-lg">
          <Sparkles className="h-3 w-3 text-primary" />
          <span className="text-[11px] font-bold tracking-wider text-primary uppercase">Top Opportunity</span>
        </div>
      )}

      {/* Header row */}
      <div className="p-4 flex items-start gap-4">
        {/* Symbol badge */}
        <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
          <span className="text-xs font-black text-foreground tracking-tight">
            {pick.symbol.replace("/USD", "").slice(0, 4)}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-foreground">{pick.symbol}</span>
            <span className="text-xs text-muted-foreground truncate">{pick.name}</span>
            <span className={cn(
              "text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider",
              pick.assetType === "crypto" ? "bg-purple-500/10 text-purple-400" : "bg-blue-500/10 text-blue-400"
            )}>
              {pick.assetType}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            {/* Action badge */}
            <span className={cn("flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded border", action.color)}>
              {action.icon}
              {action.label}
            </span>
            {/* Risk badge */}
            <span className={cn("text-xs font-semibold px-2 py-0.5 rounded", risk.color)}>
              {risk.label}
            </span>
            {/* Time horizon */}
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {pick.timeHorizon}
            </span>
          </div>
        </div>

        {/* Price + target */}
        <div className="text-right shrink-0">
          <p className="font-mono font-bold text-foreground">
            {formatGbp(pick.currentPrice)}
          </p>
          <p className="text-xs text-muted-foreground flex items-center justify-end gap-1">
            <Target className="h-3 w-3" />
            <span className="text-emerald-400 font-semibold">+{upside}%</span>
          </p>
        </div>
      </div>

      {/* Confidence */}
      <div className="px-4 pb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] text-muted-foreground">AI Confidence</span>
        </div>
        <ConfidenceBar value={pick.confidence} />
      </div>

      {/* Target range */}
      <div className="px-4 pb-3 flex gap-4 text-xs text-muted-foreground">
        <span>Target: <span className="text-foreground font-mono font-semibold">
          {new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(gbpLow)}
          {" – "}
          {new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(gbpHigh)}
        </span></span>
      </div>

      {/* Expandable reasoning */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full px-4 py-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
      >
        <span>Analysis & Key Factors</span>
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2 border-t border-border bg-muted/20">
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">{pick.reasoning}</p>
          {pick.keyFactors?.length > 0 && (
            <ul className="space-y-1">
              {pick.keyFactors.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <span className="text-primary mt-0.5">▸</span>
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function Insights() {
  const [category, setCategory] = useState<Category>("all");
  const [fetchKey, setFetchKey] = useState(0);

  const { data, isLoading, isError, error } = useQuery<InsightsResponse>({
    queryKey: ["insights", category, fetchKey],
    queryFn: () => fetchInsights(category),
    staleTime: 5 * 60 * 1000, // 5 min cache
    retry: 1,
  });

  const picks = data?.picks ?? [];
  const topOpportunity = data?.topOpportunity;

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              AI Insights
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Live market analysis powered by GPT — real prices, real picks
            </p>
          </div>

          <button
            onClick={() => setFetchKey(k => k + 1)}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors shrink-0"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            {isLoading ? "Analysing…" : "Refresh"}
          </button>
        </div>

        {/* Category filter */}
        <div className="flex gap-2 mb-6">
          {(["all", "stocks", "crypto"] as Category[]).map(c => (
            <button
              key={c}
              onClick={() => { setCategory(c); setFetchKey(k => k + 1); }}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-semibold transition-colors capitalize",
                category === c
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {c === "all" ? "All Assets" : c === "stocks" ? "Stocks & Shares" : "Crypto"}
            </button>
          ))}
        </div>

        {/* Market summary banner */}
        {data?.marketSummary && !isLoading && (
          <div className="mb-6 p-4 rounded-lg bg-card border border-border">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Market Overview</p>
            <p className="text-sm text-foreground leading-relaxed">{data.marketSummary}</p>
            {data.generatedAt && (
              <p className="text-xs text-muted-foreground/60 mt-2">
                Analysis generated {new Date(data.generatedAt).toLocaleTimeString()}
              </p>
            )}
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-lg border border-border bg-card p-4 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-1/4" />
                    <div className="h-3 bg-muted rounded w-1/3" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
            <p className="text-center text-sm text-muted-foreground py-4">
              <Sparkles className="h-4 w-4 inline mr-2 text-primary animate-pulse" />
              Fetching live market data and running AI analysis…
            </p>
          </div>
        )}

        {/* Error state */}
        {isError && !isLoading && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-2" />
            <p className="text-sm font-semibold text-foreground">Analysis Failed</p>
            <p className="text-xs text-muted-foreground mt-1">
              {error instanceof Error ? error.message : "Something went wrong. Please try again."}
            </p>
            <button
              onClick={() => setFetchKey(k => k + 1)}
              className="mt-3 px-4 py-1.5 rounded bg-primary text-primary-foreground text-sm font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty / first-load prompt */}
        {!isLoading && !isError && picks.length === 0 && (
          <div className="text-center py-20">
            <Sparkles className="h-12 w-12 text-primary/40 mx-auto mb-4" />
            <p className="text-lg font-bold text-foreground">Ready to Analyse</p>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              Click <strong>Refresh</strong> to fetch live market data and generate AI picks
            </p>
            <button
              onClick={() => setFetchKey(k => k + 1)}
              className="px-6 py-2 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              Run Analysis
            </button>
          </div>
        )}

        {/* Picks grid */}
        {!isLoading && picks.length > 0 && (
          <div className="space-y-4">
            {picks.map(pick => (
              <PickCard
                key={pick.symbol}
                pick={pick}
                isTop={pick.symbol === topOpportunity}
              />
            ))}
          </div>
        )}

        {/* Disclaimer */}
        {picks.length > 0 && (
          <div className="mt-8 p-4 rounded-lg bg-muted/30 border border-border">
            <p className="text-xs text-muted-foreground/70 leading-relaxed">
              <strong className="text-muted-foreground">⚠ Disclaimer:</strong> These AI-generated insights are for informational purposes only and do not constitute financial advice. All investments carry risk. Past performance is not indicative of future results. Always do your own research before making any investment decisions.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
