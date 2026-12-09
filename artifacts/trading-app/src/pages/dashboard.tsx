import { Layout } from "@/components/layout";
import { useGetPortfolioSummary, useGetAccount, useGetTrades } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, getColorClass, formatNumber } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, Activity, ArrowUpRight, TrendingUp } from "lucide-react";
import { PortfolioChart } from "@/components/portfolio-chart";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetPortfolioSummary();
  const { data: account, isLoading: isLoadingAccount } = useGetAccount();
  const { data: trades, isLoading: isLoadingTrades } = useGetTrades({ limit: 5 });

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Portfolio overview and market status</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Portfolio Value</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <Skeleton className="h-8 w-[120px]" />
              ) : (
                <>
                  <div className="text-2xl font-bold font-mono tracking-tight">
                    {formatCurrency(summary?.totalValue || 0)}
                  </div>
                  <p className={`text-xs mt-1 ${getColorClass(summary?.dayPnl || 0)}`}>
                    {formatCurrency(summary?.dayPnl || 0)} ({formatPercent(summary?.dayPnlPercent || 0)}) Today
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Buying Power</CardTitle>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingAccount ? (
                <Skeleton className="h-8 w-[120px]" />
              ) : (
                <div className="text-2xl font-bold font-mono tracking-tight">
                  {formatCurrency(account?.buyingPower || 0)}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Positions</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <Skeleton className="h-8 w-[60px]" />
              ) : (
                <div className="text-2xl font-bold">{summary?.openPositions || 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Strategies</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <Skeleton className="h-8 w-[60px]" />
              ) : (
                <div className="text-2xl font-bold">{summary?.activeStrategies || 0}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 lg:col-span-5 flex flex-col min-h-[400px]">
            <CardHeader className="pb-0">
              <CardTitle>Performance History</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col pt-0 mt-4 h-full p-0 sm:p-0 border-t border-border/50">
              <PortfolioChart />
            </CardContent>
          </Card>
          
          <Card className="col-span-3 lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoadingTrades ? (
                  Array(5).fill(0).map((_, i) => (
                    <div key={i} className="flex justify-between items-center">
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))
                ) : trades?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recent activity</p>
                ) : (
                  trades?.map(trade => (
                    <div key={trade.id} className="flex justify-between items-center border-b border-border/50 last:border-0 pb-3 last:pb-0">
                      <div className="flex flex-col">
                        <span className="font-mono text-sm font-bold flex items-center gap-2">
                          <span className={trade.side === 'buy' ? 'text-success' : 'text-destructive'}>
                            {trade.side.toUpperCase()}
                          </span>
                          {trade.symbol}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(trade.executedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="font-mono text-sm">
                          {formatNumber(trade.qty)} @ {trade.price ? formatCurrency(trade.price) : 'MKT'}
                        </span>
                        <Badge variant="outline" className="text-[10px] h-4 py-0 px-1 mt-1">
                          {trade.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
