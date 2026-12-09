const ALPACA_BASE_URL = "https://api.alpaca.markets";
const ALPACA_DATA_URL = "https://data.alpaca.markets";

function getHeaders() {
  const key = process.env.ALPACA_API_KEY;
  const secret = process.env.ALPACA_API_SECRET;
  if (!key || !secret) {
    throw new Error("ALPACA_API_KEY and ALPACA_API_SECRET must be set");
  }
  return {
    "APCA-API-KEY-ID": key,
    "APCA-API-SECRET-KEY": secret,
    "Content-Type": "application/json",
  };
}

async function alpacaFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Alpaca API error ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

// ---- Account ----
export async function getAlpacaAccount() {
  return alpacaFetch<AlpacaAccount>(`${ALPACA_BASE_URL}/v2/account`);
}

export interface AlpacaAccount {
  id: string;
  status: string;
  currency: string;
  buying_power: string;
  cash: string;
  portfolio_value: string;
  equity: string;
  last_equity: string;
  long_market_value: string;
  short_market_value: string;
  trading_blocked: boolean;
  account_blocked: boolean;
  pattern_day_trader: boolean;
  daytrade_count: number;
  daytrading_buying_power: string;
}

// ---- Positions ----
export async function getAlpacaPositions() {
  return alpacaFetch<AlpacaPosition[]>(`${ALPACA_BASE_URL}/v2/positions`);
}

export interface AlpacaPosition {
  symbol: string;
  asset_class: string;
  qty: string;
  market_value: string;
  avg_entry_price: string;
  current_price: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  side: string;
  change_today: string;
  change_today_pct?: string;
}

// ---- Portfolio History ----
export async function getAlpacaPortfolioHistory(period: string) {
  const periodMap: Record<string, { period: string; timeframe: string }> = {
    "1D": { period: "1D", timeframe: "5Min" },
    "1W": { period: "1W", timeframe: "1D" },
    "1M": { period: "1M", timeframe: "1D" },
    "3M": { period: "3M", timeframe: "1D" },
    "1Y": { period: "1A", timeframe: "1D" },
  };
  const p = periodMap[period] || periodMap["1W"];
  const params = new URLSearchParams({
    period: p.period,
    timeframe: p.timeframe,
    extended_hours: "false",
  });
  return alpacaFetch<AlpacaPortfolioHistory>(
    `${ALPACA_BASE_URL}/v2/account/portfolio/history?${params}`
  );
}

export interface AlpacaPortfolioHistory {
  timestamp: number[];
  equity: number[];
  profit_loss: number[];
  profit_loss_pct: number[];
  base_value: number;
  timeframe: string;
}

// ---- Orders ----
export async function placeAlpacaOrder(order: PlaceOrderParams) {
  return alpacaFetch<AlpacaOrder>(`${ALPACA_BASE_URL}/v2/orders`, {
    method: "POST",
    body: JSON.stringify(order),
  });
}

export async function getAlpacaOrders(limit = 50, symbols?: string[]) {
  const params = new URLSearchParams({
    status: "all",
    limit: String(limit),
    direction: "desc",
  });
  if (symbols?.length) {
    params.append("symbols", symbols.join(","));
  }
  return alpacaFetch<AlpacaOrder[]>(`${ALPACA_BASE_URL}/v2/orders?${params}`);
}

export interface PlaceOrderParams {
  symbol: string;
  qty?: string;
  notional?: string;
  side: "buy" | "sell";
  type: "market" | "limit";
  time_in_force: "day" | "gtc" | "ioc" | "fok";
  limit_price?: string;
}

export interface AlpacaOrder {
  id: string;
  symbol: string;
  asset_class: string;
  qty: string;
  filled_qty: string;
  filled_avg_price: string | null;
  side: "buy" | "sell";
  type: "market" | "limit";
  status: string;
  created_at: string;
  updated_at: string;
  submitted_at: string;
  failed_at: string | null;
  limit_price: string | null;
}

// ---- Assets / Search ----
export async function searchAlpacaAssets(query: string, assetClass?: string) {
  const params = new URLSearchParams({ status: "active" });
  if (assetClass) params.append("asset_class", assetClass);
  const assets = await alpacaFetch<AlpacaAsset[]>(
    `${ALPACA_BASE_URL}/v2/assets?${params}`
  );
  const q = query.toLowerCase();
  return assets
    .filter(
      (a) =>
        a.tradable &&
        (a.symbol.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q))
    )
    .slice(0, 20);
}

export interface AlpacaAsset {
  id: string;
  symbol: string;
  name: string;
  asset_class: string;
  exchange: string;
  tradable: boolean;
  status: string;
}

// ---- Market Data: Stock Quote ----
export async function getStockLatestQuote(symbol: string) {
  const params = new URLSearchParams({ symbols: symbol, feed: "iex" });
  const data = await alpacaFetch<{ quotes: Record<string, AlpacaStockQuote> }>(
    `${ALPACA_DATA_URL}/v2/stocks/quotes/latest?${params}`
  );
  return data.quotes[symbol];
}

export async function getStockLatestBar(symbol: string) {
  const params = new URLSearchParams({ symbols: symbol, feed: "iex" });
  const data = await alpacaFetch<{ bars: Record<string, AlpacaStockBar> }>(
    `${ALPACA_DATA_URL}/v2/stocks/bars/latest?${params}`
  );
  return data.bars[symbol];
}

export async function getStockSnapshot(symbol: string) {
  const params = new URLSearchParams({ symbols: symbol, feed: "iex" });
  const data = await alpacaFetch<{ snapshots: Record<string, AlpacaSnapshot> }>(
    `${ALPACA_DATA_URL}/v2/stocks/snapshots?${params}`
  );
  return data.snapshots[symbol];
}

export interface AlpacaStockQuote {
  ap: number; // ask price
  bp: number; // bid price
  t: string;  // timestamp
}

export interface AlpacaStockBar {
  o: number; // open
  h: number; // high
  l: number; // low
  c: number; // close
  v: number; // volume
  t: string; // timestamp
}

export interface AlpacaSnapshot {
  latestTrade: { p: number; t: string };
  latestQuote: { ap: number; bp: number };
  dailyBar: AlpacaStockBar;
  prevDailyBar: AlpacaStockBar;
  minuteBar?: AlpacaStockBar;
}

// ---- Market Data: Crypto Quote ----
export async function getCryptoLatestQuote(symbol: string) {
  // Alpaca crypto symbols are like BTC/USD
  const cryptoSymbol = symbol.includes("/") ? symbol : `${symbol}/USD`;
  const params = new URLSearchParams({ symbols: cryptoSymbol });
  const data = await alpacaFetch<{
    quotes: Record<string, AlpacaCryptoQuote>;
  }>(`${ALPACA_DATA_URL}/v1beta3/crypto/us/latest/quotes?${params}`);
  return data.quotes[cryptoSymbol];
}

export async function getCryptoLatestBar(symbol: string) {
  const cryptoSymbol = symbol.includes("/") ? symbol : `${symbol}/USD`;
  const params = new URLSearchParams({ symbols: cryptoSymbol });
  const data = await alpacaFetch<{
    bars: Record<string, AlpacaCryptoBar>;
  }>(`${ALPACA_DATA_URL}/v1beta3/crypto/us/latest/bars?${params}`);
  return data.bars[cryptoSymbol];
}

export interface AlpacaCryptoQuote {
  ap: number;
  bp: number;
  t: string;
}

export interface AlpacaCryptoBar {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  t: string;
}

// Helper: get current price for any asset
export async function getCurrentPrice(symbol: string, assetType: string): Promise<number> {
  if (assetType === "crypto") {
    try {
      const quote = await getCryptoLatestQuote(symbol);
      if (quote) return (quote.ap + quote.bp) / 2;
      const bar = await getCryptoLatestBar(symbol);
      return bar.c;
    } catch {
      const bar = await getCryptoLatestBar(symbol);
      return bar.c;
    }
  } else {
    try {
      const snapshot = await getStockSnapshot(symbol);
      if (snapshot?.latestTrade?.p) return snapshot.latestTrade.p;
      const bar = await getStockLatestBar(symbol);
      return bar.c;
    } catch {
      const bar = await getStockLatestBar(symbol);
      return bar.c;
    }
  }
}
