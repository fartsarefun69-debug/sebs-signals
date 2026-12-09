import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Dashboard from '@/pages/dashboard';
import Positions from '@/pages/positions';
import Strategies from '@/pages/strategies';
import StrategyNew from '@/pages/strategy-new';
import Trades from '@/pages/trades';
import Markets from '@/pages/markets';
import Insights from '@/pages/insights';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { initExchangeRate } from '@/lib/currency';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/positions" component={Positions} />
      <Route path="/strategies" component={Strategies} />
      <Route path="/strategies/new" component={StrategyNew} />
      <Route path="/trades" component={Trades} />
      <Route path="/markets" component={Markets} />
      <Route path="/insights" component={Insights} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
    // Fetch live USD→GBP rate once on startup
    initExchangeRate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
