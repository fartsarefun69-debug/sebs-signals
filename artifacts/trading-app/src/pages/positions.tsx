import { Layout } from "@/components/layout";
import { useGetPositions } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatPercent, formatNumber, getColorClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Positions() {
  const { data: positions, isLoading } = useGetPositions();

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Positions</h1>
          <p className="text-muted-foreground mt-1">Manage your active market exposure</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Open Positions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : positions?.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <p>No open positions</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Symbol</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Avg Entry</TableHead>
                    <TableHead className="text-right">Current</TableHead>
                    <TableHead className="text-right">Market Value</TableHead>
                    <TableHead className="text-right">Unrealized P&L</TableHead>
                    <TableHead className="text-right">Today</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {positions?.map((pos) => (
                    <TableRow key={`${pos.assetType}-${pos.symbol}`}>
                      <TableCell className="font-medium font-mono">{pos.symbol}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize text-[10px]">
                          {pos.assetType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">{formatNumber(pos.qty)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(pos.avgEntryPrice)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(pos.currentPrice)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(pos.marketValue)}</TableCell>
                      <TableCell className="text-right">
                        <div className={`font-mono font-medium ${getColorClass(pos.unrealizedPnl)}`}>
                          {formatCurrency(pos.unrealizedPnl)}
                        </div>
                        <div className={`text-xs ${getColorClass(pos.unrealizedPnlPercent)}`}>
                          {formatPercent(pos.unrealizedPnlPercent)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className={`font-mono ${getColorClass(pos.changeToday)}`}>
                          {formatCurrency(pos.changeToday)}
                        </div>
                        <div className={`text-xs ${getColorClass(pos.changeTodayPercent)}`}>
                          {formatPercent(pos.changeTodayPercent)}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
