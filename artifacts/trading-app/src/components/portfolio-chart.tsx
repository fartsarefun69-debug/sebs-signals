import { useGetPortfolioHistory } from "@workspace/api-client-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";

type Period = "1D" | "1W" | "1M" | "3M" | "1Y";

export function PortfolioChart() {
  const [period, setPeriod] = useState<Period>("1M");
  const { data, isLoading } = useGetPortfolioHistory({ period });

  if (isLoading) {
    return <div className="h-full w-full flex items-center justify-center text-muted-foreground">Loading chart...</div>;
  }

  if (!data?.points || data.points.length === 0) {
    return <div className="h-full w-full flex items-center justify-center text-muted-foreground">No history data available</div>;
  }

  const isPositive = parseFloat(data.points[data.points.length - 1].value) >= parseFloat(data.baseValue);
  const color = isPositive ? "hsl(var(--success))" : "hsl(var(--destructive))";

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex justify-end px-6 pb-2">
        <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <TabsList className="h-8 bg-transparent">
            {["1D", "1W", "1M", "3M", "1Y"].map((p) => (
              <TabsTrigger key={p} value={p} className="text-xs px-2 data-[state=active]:bg-muted">
                {p}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className="flex-1 min-h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.points} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="timestamp" 
              hide={true} 
            />
            <YAxis 
              domain={['auto', 'auto']} 
              hide={true} 
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="rounded-lg border border-border bg-card p-2 shadow-sm text-xs font-mono">
                      <div className="font-bold text-foreground mb-1">
                        {formatCurrency(payload[0].value as number)}
                      </div>
                      <div className="text-muted-foreground">
                        {new Date(payload[0].payload.timestamp).toLocaleString()}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorValue)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
