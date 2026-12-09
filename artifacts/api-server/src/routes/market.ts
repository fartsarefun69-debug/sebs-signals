import { Router } from "express";
import {
  searchAlpacaAssets,
  getStockSnapshot,
  getCryptoLatestQuote,
  getCryptoLatestBar,
  getStockLatestBar,
} from "../lib/alpaca";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/market/search", requireAuth, async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const type = String(req.query.type || "all");
    if (!q) {
      res.status(400).json({ error: "Search query is required" });
      return;
    }

    const assetClasses: string[] = [];
    if (type === "stock" || type === "all") assetClasses.push("us_equity");
    if (type === "crypto" || type === "all") assetClasses.push("crypto");

    const results = await Promise.all(
      assetClasses.map((ac) => searchAlpacaAssets(q, ac))
    );

    const flat = results
      .flat()
      .slice(0, 20)
      .map((a) => ({
        symbol: a.symbol,
        name: a.name,
        assetType: a.asset_class === "crypto" ? "crypto" : "stock",
        exchange: a.exchange || null,
        tradable: a.tradable,
      }));

    res.json(flat);
  } catch (err) {
    req.log.error({ err }, "Failed to search symbols");
    res.status(500).json({ error: "Failed to search symbols" });
  }
});

router.get("/market/quote", requireAuth, async (req, res) => {
  try {
    const symbol = String(req.query.symbol || "").toUpperCase();
    const assetType = String(req.query.assetType || "stock");

    if (!symbol) {
      res.status(400).json({ error: "symbol is required" });
      return;
    }

    if (assetType === "crypto") {
      const cryptoSymbol = symbol.includes("/") ? symbol : `${symbol}/USD`;
      const [quoteResult, barResult] = await Promise.allSettled([
        getCryptoLatestQuote(cryptoSymbol),
        getCryptoLatestBar(cryptoSymbol),
      ]);

      let price = 0;
      let open = 0;
      let high = 0;
      let low = 0;
      let volume = "0";
      let previousClose = 0;

      if (barResult.status === "fulfilled" && barResult.value) {
        const b = barResult.value;
        open = b.o;
        high = b.h;
        low = b.l;
        price = b.c;
        volume = b.v.toFixed(4);
        previousClose = b.o;
      }
      if (quoteResult.status === "fulfilled" && quoteResult.value) {
        price = (quoteResult.value.ap + quoteResult.value.bp) / 2;
      }

      const change = price - previousClose;
      const changePercent = previousClose > 0 ? ((price - previousClose) / previousClose) * 100 : 0;

      res.json({
        symbol,
        assetType: "crypto",
        price: price.toFixed(4),
        open: open.toFixed(4),
        high: high.toFixed(4),
        low: low.toFixed(4),
        previousClose: previousClose.toFixed(4),
        change: change.toFixed(4),
        changePercent: changePercent.toFixed(2),
        volume,
        timestamp: new Date().toISOString(),
      });
    } else {
      const snapshot = await getStockSnapshot(symbol);
      if (!snapshot) {
        res.status(404).json({ error: `Quote not found for ${symbol}` });
        return;
      }

      const price = snapshot.latestTrade?.p ?? snapshot.dailyBar?.c ?? 0;
      const prevClose = snapshot.prevDailyBar?.c ?? 0;
      const change = price - prevClose;
      const changePercent = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;

      res.json({
        symbol,
        assetType: "stock",
        price: price.toFixed(2),
        open: (snapshot.dailyBar?.o ?? 0).toFixed(2),
        high: (snapshot.dailyBar?.h ?? 0).toFixed(2),
        low: (snapshot.dailyBar?.l ?? 0).toFixed(2),
        previousClose: prevClose.toFixed(2),
        change: change.toFixed(2),
        changePercent: changePercent.toFixed(2),
        volume: (snapshot.dailyBar?.v ?? 0).toString(),
        timestamp: new Date().toISOString(),
      });
    }
  } catch (err) {
    req.log.error({ err }, "Failed to fetch quote");
    res.status(404).json({ error: "Quote not found" });
  }
});

export default router;
