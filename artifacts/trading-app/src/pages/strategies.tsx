import { Layout } from "@/components/layout";
import { useGetStrategies, useToggleStrategy, useDeleteStrategy } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Play, Pause, Trash2, Settings2 } from "lucide-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { getGetStrategiesQueryKey } from "@workspace/api-client-react";

export default function Strategies() {
  const { data: strategies, isLoading } = useGetStrategies();
  const toggleStrategy = useToggleStrategy();
  const deleteStrategy = useDeleteStrategy();
  const queryClient = useQueryClient();

  const handleToggle = (id: number) => {
    toggleStrategy.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStrategiesQueryKey() });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this strategy?")) {
      deleteStrategy.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetStrategiesQueryKey() });
        }
      });
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Strategies</h1>
            <p className="text-muted-foreground mt-1">Configure automated trading rules</p>
          </div>
          <Link href="/strategies/new" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 gap-2">
            <Plus className="h-4 w-4" />
            New Strategy
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-[100px] w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : strategies?.length === 0 ? (
          <Card className="border-dashed bg-transparent shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Settings2 className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
              <h3 className="text-lg font-medium">No strategies defined</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm mb-6">
                Automate your trading by setting up conditions and actions for specific assets.
              </p>
              <Link href="/strategies/new" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 gap-2">
                <Plus className="h-4 w-4" />
                Create First Strategy
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {strategies?.map((strategy) => (
              <Card key={strategy.id} className={`transition-colors ${strategy.status === 'active' ? 'border-success/50 bg-success/5' : ''}`}>
                <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      {strategy.name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 font-mono text-xs">
                      <span className="font-bold text-foreground">{strategy.symbol}</span>
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-4">
                        {strategy.assetType}
                      </Badge>
                    </CardDescription>
                  </div>
                  <Switch 
                    checked={strategy.status === 'active'}
                    onCheckedChange={() => handleToggle(strategy.id)}
                    disabled={toggleStrategy.isPending}
                  />
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <div className="bg-background rounded-md p-3 text-xs font-mono space-y-2 border border-border">
                    <div className="flex gap-2">
                      <span className="text-muted-foreground w-12">ACTION:</span>
                      <span className={strategy.action.side === 'buy' ? 'text-success' : 'text-destructive'}>
                        {strategy.action.side.toUpperCase()}
                      </span>
                      <span>{strategy.action.orderType.toUpperCase()}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-muted-foreground w-12">WHEN:</span>
                      <div className="space-y-1 flex-1">
                        {strategy.conditions.map((cond, i) => (
                          <div key={i} className="text-foreground">
                            {cond.type} {cond.value ? `(${cond.value})` : ''}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
                    <span className="flex items-center gap-1">
                      {strategy.status === 'active' ? <Play className="h-3 w-3 text-success" /> : <Pause className="h-3 w-3" />}
                      {strategy.status === 'active' ? 'Running' : 'Paused'}
                    </span>
                    <span>{strategy.tradesExecuted} trades</span>
                  </div>
                  
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                    <Button variant="ghost" size="sm" className="h-8 px-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(strategy.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
