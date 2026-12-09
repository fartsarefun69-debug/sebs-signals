import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Route, Switch, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { initExchangeRate } from "@/lib/currency";
import { useMe } from "@/hooks/use-me";
import { Layout } from "@/components/layout";
import LandingPage from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Positions from "@/pages/positions";
import Strategies from "@/pages/strategies";
import StrategyNew from "@/pages/strategy-new";
import Trades from "@/pages/trades";
import Markets from "@/pages/markets";
import Insights from "@/pages/insights";
import AccountsPage from "@/pages/accounts";
import NotFound from "@/pages/not-found";
import { Shield } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

// REQUIRED — resolves the publishable key from window.location.hostname so the
// same build serves multiple Clerk custom domains.
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// REQUIRED — empty in dev (Clerk hits dev FAPI directly), auto-set in prod.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY environment variable");
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#E82126",
    colorForeground: "#F7F7F7",
    colorMutedForeground: "#8A8A8A",
    colorDanger: "#E82126",
    colorBackground: "#141414",
    colorInput: "#1F1F1F",
    colorInputForeground: "#F7F7F7",
    colorNeutral: "#F7F7F7",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.25rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#141414] border border-[#242424] rounded w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[#F7F7F7] font-bold tracking-tight",
    headerSubtitle: "text-[#8A8A8A]",
    socialButtonsBlockButtonText: "text-[#F7F7F7] font-medium",
    formFieldLabel: "text-[#F7F7F7] text-xs uppercase tracking-wider font-semibold",
    footerActionLink: "text-[#E82126] hover:text-[#E82126]/80 font-semibold",
    footerActionText: "text-[#8A8A8A]",
    dividerText: "text-[#8A8A8A]",
    identityPreviewEditButton: "text-[#E82126]",
    formFieldSuccessText: "text-[#27A655]",
    alertText: "text-[#F7F7F7]",
    logoBox: "h-12 mb-2",
    logoImage: "h-12 w-12",
    socialButtonsBlockButton: "bg-[#1F1F1F] border border-[#2A2A2A] hover:bg-[#262626]",
    formButtonPrimary: "bg-[#E82126] hover:bg-[#D41E23] text-white font-semibold",
    formFieldInput: "bg-[#1F1F1F] border border-[#2A2A2A] text-[#F7F7F7]",
    footerAction: "border-t border-[#242424]",
    dividerLine: "bg-[#242424]",
    alert: "bg-[#E82126]/10 border border-[#E82126]/30",
    otpCodeFieldInput: "bg-[#1F1F1F] border border-[#2A2A2A] text-[#F7F7F7]",
    formFieldRow: "gap-2",
    main: "gap-4",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-8">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-8">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
      />
    </div>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <>
      <Show when="signed-in">
        <Component />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function DeveloperOnlyGate({ component: Component }: { component: React.ComponentType }) {
  const { isDeveloper, isLoading } = useMe();

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
          Checking account permissions...
        </div>
      </Layout>
    );
  }

  if (!isDeveloper) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto my-16 p-6 rounded border border-border bg-card text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded bg-primary/15 text-primary flex items-center justify-center">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">Developer Access Required</h2>
          <p className="text-sm text-muted-foreground">
            Your Standard account has view-only access to Dashboard and Markets. Trading,
            strategies, AI insights, and account management are restricted to Developer accounts.
          </p>
          <div className="pt-2">
            <Link href="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  return <Component />;
}

function DeveloperRoute({ component }: { component: React.ComponentType }) {
  return (
    <>
      <Show when="signed-in">
        <DeveloperOnlyGate component={component} />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Sign in to Sebs Signals",
            subtitle: "Access your trading terminal",
          },
        },
        signUp: {
          start: {
            title: "Create a Standard Account",
            subtitle: "View live dashboard and markets in GBP",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkQueryClientCacheInvalidator />
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route path="/dashboard">{() => <ProtectedRoute component={Dashboard} />}</Route>
            <Route path="/markets">{() => <ProtectedRoute component={Markets} />}</Route>
            <Route path="/positions">{() => <DeveloperRoute component={Positions} />}</Route>
            <Route path="/strategies">{() => <DeveloperRoute component={Strategies} />}</Route>
            <Route path="/strategies/new">{() => <DeveloperRoute component={StrategyNew} />}</Route>
            <Route path="/trades">{() => <DeveloperRoute component={Trades} />}</Route>
            <Route path="/insights">{() => <DeveloperRoute component={Insights} />}</Route>
            <Route path="/accounts">{() => <DeveloperRoute component={AccountsPage} />}</Route>
            <Route component={NotFound} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
    initExchangeRate();
  }, []);

  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
