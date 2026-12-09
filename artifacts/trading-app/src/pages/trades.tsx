import { Layout } from "@/components/layout";
import { useGetTrades, useExecuteTrade } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetTradesQueryKey, TradeInputSide, TradeInputOrderType, TradeInputAssetType } from "@workspace/api-client-react";
import { useToast } from "@/components/ui/use-toast";

export default function Trades() {
  const [symbolFilter, setSymbolFilter] = useState("");
  const { data: trades, isLoading } = useGetTrades({ symbol: symbolFilter || undefined, limit: 100 });
  const executeTrade = useExecuteTrade();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [tradeSymbol, setTradeSymbol] = useState("");
  const [tradeSide, setTradeSide] = useState<TradeInputSide>("buy");
  const [tradeOrderType, setTradeOrderType] = useState<TradeInputOrderType>("market");
  const [tradeQty, setTradeQty] = useState("");
  const [tradeLimitPrice, setTradeLimitPrice] = useState("");

  const handleExecuteTrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeSymbol || !tradeQty) return;

    executeTrade.mutate({
      data: {
        symbol: tradeSymbol.toUpperCase(),
        side: tradeSide,
        orderType: tradeOrderType,
        qty: parseFloat(tradeQty),
        limitPrice: tradeOrderType === "limit" && tradeLimitPrice ? parseFloat(tradeLimitPrice) : undefined,
        assetType: "stock" // Defaulting to stock for manual trades in this simple form
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Trade Executed",
          description: `Successfully placed ${tradeSide} order for ${tradeQty} ${tradeSymbol.toUpperCase()}`,
        });
        setTradeSymbol("");
        setTradeQty("");
        setTradeLimitPrice("");
        queryClient.invalidateQueries({ queryKey: getGetTradesQueryKey() });
      },
      onError: (err: any) => {
        toast({
          title: "Trade Failed",
          description: err.message || "Failed to execute trade",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trades</h1>
          <p className="text-muted-foreground mt-1">Manual execution and execution history</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-1 border-primary/20">
            <CardHeader>
              <CardTitle>Execute Trade</CardTitle>
              <CardDescription>Manual order entry</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleExecuteTrade} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Symbol</label>
                  <Input 
                    placeholder="AAPL, BTC, etc." 
                    value={tradeSymbol}
                    onChange={(e) => setTradeSymbol(e.target.value)}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Side</label>
                    <Select value={tradeSide} onValueChange={(v: TradeInputSide) => setTradeSide(v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Side" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="buy">Buy</SelectItem>
                        <SelectItem value="sell">Sell</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Type</label>
                    <Select value={tradeOrderType} onValueChange={(v: TradeInputOrderType) => setTradeOrderType(v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="market">Market</SelectItem>
                        <SelectItem value="limit">Limit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Quantity</label>
                  <Input 
                    type="number" 
                    step="0.0000001" 
                    min="0"
                    placeholder="0.00" 
                    value={tradeQty}
                    onChange={(e) => setTradeQty(e.target.value)}
                    required
                  />
                </div>

                {tradeOrderType === "limit" && (
                  <div className="space-y-2 animate-in slide-in-from-top-2">
                    <label className="text-sm font-medium">Limit Price</label>
                    <Input 
                      type="number" 
                      step="0.01" 
                      min="0"
                      placeholder="0.00" 
                      value={tradeLimitPrice}
                      onChange={(e) => setTradeLimitPrice(e.target.value)}
                      required
                    />
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="w-full" 
                  variant={tradeSide === 'buy' ? 'success' : 'destructive'}
                  disabled={executeTrade.isPending || !tradeSymbol || !tradeQty}
                >
                  {executeTrade.isPending ? "Executing..." : `${tradeSide.toUpperCase()} ${tradeSymbol.toUpperCase()}`}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Execution History</CardTitle>
              </div>
              <div className="w-48">
                <SearchInput 
                  placeholder="Filter symbol..." 
                  value={symbolFilter}
                  onChange={(e) => setSymbolFilter(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : trades?.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground border-t border-border">
                  <p>No trades found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Symbol</TableHead>
                      <TableHead>Side</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trades?.map((trade) => (
                      <TableRow key={trade.id}>
                        <TableCell className="text-muted-foreground text-xs font-mono">
                          {new Date(trade.executedAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="font-medium font-mono">{trade.symbol}</TableCell>
                        <TableCell>
                          <span className={trade.side === 'buy' ? 'text-success' : 'text-destructive'}>
                            {trade.side.toUpperCase()}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono">{formatNumber(trade.qty)}</TableCell>
                        <TableCell className="text-right font-mono">
                          {trade.price ? formatCurrency(trade.price) : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={trade.status === 'filled' ? 'success' : trade.status === 'failed' ? 'destructive' : 'secondary'} className="text-[10px]">
                            {trade.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          {trade.strategyName ? (
                            <span className="text-primary truncate max-w-[100px] block" title={trade.strategyName}>
                              Auto: {trade.strategyName}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Manual</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
