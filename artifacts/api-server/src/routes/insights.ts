import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../lib/logger.js";
import { requireDeveloper } from "../middlewares/auth";

const router = Router();

const POPULAR_STOCKS = ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN", "GOOGL", "META", "AMD", "PLTR", "COIN"];
const POPULAR_CRYPTO = ["BTC/USD", "ETH/USD", "SOL/USD", "DOGE/USD", "XRP/USD"];

const ALPACA_BASE_URL = process.env.ALPACA_BASE_URL ?? "https://paper-api.alpaca.markets";
const ALPACA_DATA_URL = "https://data.alpaca.markets";
const ALPACA_HEADERS = {
  "APCA-API-KEY-ID": process.env.ALPACA_API_KEY ?? "",
  "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET ?? "",
  "Content-Type": "application/json",
};

async function fetchStockSnapshots(symbols: string[]) {
  try {
    const url = `${ALPACA_DATA_URL}/v2/stocks/snapshots?symbols=${symbols.join(",")}`;
    const res = await fetch(url, { headers: ALPACA_HEADERS });
    if (!res.ok) return null;
    return res.json() as Promise<Record<string, {
      latestTrade?: { p: number };
      dailyBar?: { o: number; h: number; l: number; c: number; v: number };
      prevDailyBar?: { c: number };
    }>>;
  } catch {
    return null;
  }
}

async function fetchCryptoQuotes(symbols: string[]) {
  try {
    const encoded = symbols.map(s => encodeURIComponent(s)).join(",");
    const url = `${ALPACA_DATA_URL}/v1beta3/crypto/us/latest/quotes?symbols=${encoded}`;
    const res = await fetch(url, { headers: ALPACA_HEADERS });
    if (!res.ok) return null;
    const data = await res.json() as { quotes?: Record<string, { ap: number; bp: number }> };
    return data.quotes ?? null;
  } catch {
    return null;
  }
}

function buildMarketContext(
  stockData: Record<string, { latestTrade?: { p: number }; dailyBar?: { c: number; v: number }; prevDailyBar?: { c: number } }> | null,
  cryptoData: Record<string, { ap: number; bp: number }> | null
): string {
  const lines: string[] = ["=== CURRENT MARKET DATA ===\n"];

  if (stockData) {
    lines.push("-- US STOCKS --");
    for (const [symbol, snap] of Object.entries(stockData)) {
      const price = snap.latestTrade?.p ?? snap.dailyBar?.c ?? 0;
      const prevClose = snap.prevDailyBar?.c ?? price;
      const change = prevClose > 0 ? (((price - prevClose) / prevClose) * 100).toFixed(2) : "0.00";
      const vol = snap.dailyBar?.v ?? 0;
      lines.push(`${symbol}: $${price.toFixed(2)} (${Number(change) >= 0 ? "+" : ""}${change}% today, vol: ${(vol / 1_000_000).toFixed(1)}M)`);
    }
    lines.push("");
  }

  if (cryptoData) {
    lines.push("-- CRYPTO --");
    for (const [symbol, q] of Object.entries(cryptoData)) {
      const mid = ((q.ap + q.bp) / 2).toFixed(2);
      lines.push(`${symbol}: $${mid}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

// GET /api/insights
router.get("/insights", requireDeveloper, async (req, res) => {
  const category = (req.query.category as string) ?? "all";

  try {
    // Fetch market data in parallel
    const wantStocks = category === "all" || category === "stocks";
    const wantCrypto = category === "all" || category === "crypto";

    const [stockData, cryptoData] = await Promise.all([
      wantStocks ? fetchStockSnapshots(POPULAR_STOCKS) : Promise.resolve(null),
      wantCrypto ? fetchCryptoQuotes(POPULAR_CRYPTO) : Promise.resolve(null),
    ]);

    const marketContext = buildMarketContext(stockData, cryptoData);

    const systemPrompt = `You are an expert financial analyst and algorithmic trading advisor for a UK-based trader.
You analyse real-time market data and provide clear, data-driven investment recommendations.
Always respond with a single valid JSON object — no markdown, no code fences, just raw JSON.
Be concise, specific, and honest about risk. Base your reasoning on the price data provided.
Include a mix of asset types where relevant to the category requested.
Market data is provided in USD. Return currentPrice, targetLow, targetHigh in USD — the app will convert to GBP for display.`;

    const userPrompt = `${marketContext}

Analyse the data above and return your top investment picks for the category: "${category}".

Return EXACTLY this JSON structure:
{
  "picks": [
    {
      "symbol": "TICKER",
      "name": "Full Company/Asset Name",
      "assetType": "stock" | "crypto",
      "action": "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL",
      "confidence": <integer 0-100>,
      "riskLevel": "low" | "medium" | "high",
      "currentPrice": <number>,
      "targetLow": <number>,
      "targetHigh": <number>,
      "timeHorizon": "short-term (days)" | "medium-term (weeks)" | "long-term (months)",
      "reasoning": "<2-3 sentences explaining the recommendation based on the data>",
      "keyFactors": ["<factor 1>", "<factor 2>", "<factor 3>"]
    }
  ],
  "marketSummary": "<2-3 sentence overview of current market conditions, relevant to a UK investor>",
  "topOpportunity": "<symbol of your single highest-conviction pick>",
  "generatedAt": "${new Date().toISOString()}"
}

Return 6-8 picks. Prioritise ${category === "crypto" ? "crypto assets" : category === "stocks" ? "stocks and shares" : "a mix of stocks and crypto"}. 
Only include assets from the data provided. Be realistic with targets — typically 5-20% moves.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.6-terra",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const rawContent = response.choices[0]?.message?.content ?? "{}";

    // Strip markdown fences if model wraps despite instructions
    const cleaned = rawContent.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    res.json({ ...parsed, generatedAt: parsed.generatedAt ?? new Date().toISOString() });
  } catch (err) {
    logger.error({ err }, "Failed to generate AI insights");
    res.status(500).json({ error: "Failed to generate insights. Please try again." });
  }
});

export default router;
