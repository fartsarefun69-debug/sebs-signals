import { Layout } from "@/components/layout";
import { useGetWatchlist, useSearchSymbols, useAddToWatchlist, useRemoveFromWatchlist, getSearchSymbolsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatPercent, formatNumber, getColorClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchInput } from "@/components/ui/search-input";
import { Button } from "@/components/ui/button";
import { Trash2, Plus } from "lucide-react";
import { useState } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWatchlistQueryKey } from "@workspace/api-client-react";
import { useMe } from "@/hooks/use-me";

export default function Markets() {
  const { isDeveloper } = useMe();
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  
  const { data: watchlist, isLoading: isLoadingWatchlist } = useGetWatchlist();
  const { data: searchResults, isLoading: isLoadingSearch } = useSearchSymbols(
    { q: debouncedSearch, type: "all" },
    { query: { queryKey: getSearchSymbolsQueryKey({ q: debouncedSearch, type: "all" }), enabled: debouncedSearch.length > 0 } }
  );

  const queryClient = useQueryClient();
  const addToWatchlist = useAddToWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  const handleAdd = (symbol: string, assetType: "stock" | "crypto") => {
    addToWatchlist.mutate(
      { data: { symbol, assetType } },
      {
        onSuccess: () => {
          setSearchQuery("");
          queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        }
      }
    );
  };

  const handleRemove = (symbol: string) => {
    removeFromWatchlist.mutate(
      { symbol },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        }
      }
    );
  };

  const isSymbolInWatchlist = (symbol: string) => {
    return watchlist?.some(item => item.symbol === symbol) ?? false;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Markets</h1>
          <p className="text-muted-foreground mt-1">Live market data and symbols tracking</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {isDeveloper && (
          <Card className="md:col-span-1 border-primary/20">
            <CardHeader>
              <CardTitle>Search Symbols</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <SearchInput 
                  placeholder="Search stocks, crypto..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                {debouncedSearch.length > 0 && (
                  <div className="space-y-2 mt-4 max-h-[400px] overflow-y-auto pr-2">
                    {isLoadingSearch ? (
                      <div className="space-y-2">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                      </div>
                    ) : searchResults?.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No results found</p>
                    ) : (
                      searchResults?.map((result) => {
                        const inWatchlist = isSymbolInWatchlist(result.symbol);
                        return (
                          <div key={`${result.assetType}-${result.symbol}`} className="flex items-center justify-between p-3 rounded-md border border-border bg-background hover:bg-muted/50 transition-colors">
                            <div className="flex flex-col">
                              <span className="font-bold font-mono text-sm">{result.symbol}</span>
                              <span className="text-xs text-muted-foreground truncate max-w-[120px]">{result.name}</span>
                            </div>
                            <Button 
                              variant={inWatchlist ? "secondary" : "default"} 
                              size="sm" 
                              className="h-7 px-2"
                              disabled={inWatchlist || addToWatchlist.isPending}
                              onClick={() => handleAdd(result.symbol, result.assetType)}
                            >
                              {inWatchlist ? 'Added' : <><Plus className="h-3 w-3 mr-1" /> Add</>}
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          )}

          <Card className={isDeveloper ? "md:col-span-2" : "md:col-span-3"}>
            <CardHeader>
              <CardTitle>Watchlist</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoadingWatchlist ? (
                <div className="p-6 space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : watchlist?.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground border-t border-border">
                  <p>Watchlist is empty. Search and add symbols to track them.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Symbol</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Change</TableHead>
                      <TableHead className="text-right">Volume</TableHead>
                      <TableHead className="text-right"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {watchlist?.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="font-medium font-mono">{item.symbol}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-[120px]">{item.name}</div>
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          {formatCurrency(item.price)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className={`font-mono ${getColorClass(item.change)}`}>
                            {formatCurrency(item.change)}
                          </div>
                          <div className={`text-xs ${getColorClass(item.changePercent)}`}>
                            {formatPercent(item.changePercent)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground">
                          {item.volume ? formatNumber(item.volume) : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {isDeveloper && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleRemove(item.symbol)}
                            disabled={removeFromWatchlist.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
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
