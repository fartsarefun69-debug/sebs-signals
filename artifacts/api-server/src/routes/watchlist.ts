import { Router } from "express";
import { db, watchlistTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getCurrentPrice, getStockSnapshot, getCryptoLatestQuote, getCryptoLatestBar } from "../lib/alpaca";
import { requireAuth, requireDeveloper } from "../middlewares/auth";

const router = Router();

router.get("/watchlist", requireAuth, async (req, res) => {
  try {
    const items = await db.select().from(watchlistTable);
    const withQuotes = await Promise.all(
      items.map(async (item) => {
        try {
          let price = 0;
          let change = 0;
          let changePercent = 0;
          let volume: string | null = null;

          if (item.assetType === "crypto") {
            const symbol = item.symbol.includes("/") ? item.symbol : `${item.symbol}/USD`;
            const [quote, bar] = await Promise.allSettled([
              getCryptoLatestQuote(symbol),
              getCryptoLatestBar(symbol),
            ]);
            if (bar.status === "fulfilled" && bar.value) {
              const b = bar.value;
              price = (b.o + b.c) / 2;
              change = b.c - b.o;
              changePercent = b.o > 0 ? ((b.c - b.o) / b.o) * 100 : 0;
              volume = b.v.toFixed(4);
            }
            if (quote.status === "fulfilled" && quote.value) {
              price = (quote.value.ap + quote.value.bp) / 2;
            }
          } else {
            const snapshot = await getStockSnapshot(item.symbol);
            if (snapshot) {
              price = snapshot.latestTrade?.p ?? snapshot.dailyBar?.c ?? 0;
              const prevClose = snapshot.prevDailyBar?.c ?? price;
              change = price - prevClose;
              changePercent = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;
              volume = snapshot.dailyBar?.v?.toString() ?? null;
            }
          }

          return {
            id: item.id,
            symbol: item.symbol,
            name: item.name,
            assetType: item.assetType,
            price: price.toFixed(item.assetType === "crypto" ? 4 : 2),
            change: change.toFixed(2),
            changePercent: changePercent.toFixed(2),
            volume,
            addedAt: item.addedAt.toISOString(),
          };
        } catch {
          return {
            id: item.id,
            symbol: item.symbol,
            name: item.name,
            assetType: item.assetType,
            price: "0.00",
            change: "0.00",
            changePercent: "0.00",
            volume: null,
            addedAt: item.addedAt.toISOString(),
          };
        }
      })
    );
    res.json(withQuotes);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch watchlist");
    res.status(500).json({ error: "Failed to fetch watchlist" });
  }
});

router.post("/watchlist", requireDeveloper, async (req, res) => {
  try {
    const { symbol, assetType = "stock" } = req.body as { symbol: string; assetType: string };
    if (!symbol) {
      res.status(400).json({ error: "Symbol is required" });
      return;
    }
    const upperSymbol = symbol.toUpperCase();

    // Verify symbol exists by fetching a price
    let price = 0;
    let name = upperSymbol;
    try {
      price = await getCurrentPrice(upperSymbol, assetType);
    } catch {
      res.status(400).json({ error: `Symbol ${upperSymbol} not found or not tradable` });
      return;
    }

    const [item] = await db
      .insert(watchlistTable)
      .values({ symbol: upperSymbol, name, assetType })
      .onConflictDoNothing()
      .returning();

    if (!item) {
      res.status(400).json({ error: `${upperSymbol} is already in your watchlist` });
      return;
    }

    res.status(201).json({
      id: item.id,
      symbol: item.symbol,
      name: item.name,
      assetType: item.assetType,
      price: price.toFixed(assetType === "crypto" ? 4 : 2),
      change: "0.00",
      changePercent: "0.00",
      volume: null,
      addedAt: item.addedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to add to watchlist");
    res.status(500).json({ error: "Failed to add to watchlist" });
  }
});

router.delete("/watchlist/:symbol", requireDeveloper, async (req, res) => {
  try {
    const symbol = String(req.params.symbol).toUpperCase();
    const deleted = await db
      .delete(watchlistTable)
      .where(eq(watchlistTable.symbol, symbol))
      .returning();
    if (!deleted.length) {
      res.status(404).json({ error: "Symbol not found in watchlist" });
      return;
    }
    res.json({ success: true, message: `${symbol} removed from watchlist` });
  } catch (err) {
    req.log.error({ err }, "Failed to remove from watchlist");
    res.status(500).json({ error: "Failed to remove from watchlist" });
  }
});

export default router;
