import { Router } from "express";
import {
  getAlpacaAccount,
  getAlpacaPositions,
  getAlpacaPortfolioHistory,
} from "../lib/alpaca";
import { db } from "@workspace/db";
import { strategiesTable, tradeLogTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/portfolio/summary", requireAuth, async (req, res) => {
  try {
    const [acct, positions, [{ activeCount }], [{ tradeCount }]] =
      await Promise.all([
        getAlpacaAccount(),
        getAlpacaPositions(),
        db
          .select({ activeCount: count() })
          .from(strategiesTable)
          .where(eq(strategiesTable.status, "active")),
        db.select({ tradeCount: count() }).from(tradeLogTable),
      ]);

    const equity = parseFloat(acct.equity);
    const lastEquity = parseFloat(acct.last_equity);
    const dayPnl = equity - lastEquity;
    const dayPnlPct = lastEquity > 0 ? (dayPnl / lastEquity) * 100 : 0;

    const portfolioValue = parseFloat(acct.portfolio_value);
    const cash = parseFloat(acct.cash);
    const invested = portfolioValue - cash;

    let totalUnrealizedPnl = 0;
    let totalCost = 0;
    for (const pos of positions) {
      totalUnrealizedPnl += parseFloat(pos.unrealized_pl);
      const mv = parseFloat(pos.market_value);
      const pl = parseFloat(pos.unrealized_pl);
      totalCost += mv - pl;
    }
    const totalPnlPct = totalCost > 0 ? (totalUnrealizedPnl / totalCost) * 100 : 0;

    res.json({
      totalValue: portfolioValue.toFixed(2),
      cash: cash.toFixed(2),
      investedValue: invested.toFixed(2),
      totalPnl: totalUnrealizedPnl.toFixed(2),
      totalPnlPercent: totalPnlPct.toFixed(2),
      dayPnl: dayPnl.toFixed(2),
      dayPnlPercent: dayPnlPct.toFixed(2),
      openPositions: positions.length,
      activeStrategies: activeCount,
      totalTrades: tradeCount,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch portfolio summary");
    res.status(500).json({ error: "Failed to fetch portfolio summary" });
  }
});

router.get("/portfolio/positions", requireAuth, async (req, res) => {
  try {
    const positions = await getAlpacaPositions();
    const mapped = positions.map((p) => ({
      symbol: p.symbol,
      assetType: p.asset_class === "crypto" ? "crypto" : "stock",
      qty: p.qty,
      marketValue: p.market_value,
      avgEntryPrice: p.avg_entry_price,
      currentPrice: p.current_price,
      unrealizedPnl: p.unrealized_pl,
      unrealizedPnlPercent: (parseFloat(p.unrealized_plpc) * 100).toFixed(2),
      side: p.side,
      changeToday: p.change_today,
      changeTodayPercent: p.change_today_pct ?? "0",
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch positions");
    res.status(500).json({ error: "Failed to fetch positions" });
  }
});

router.get("/portfolio/history", requireAuth, async (req, res) => {
  try {
    const period = String(req.query.period || "1W");
    const history = await getAlpacaPortfolioHistory(period);
    const points = (history.timestamp ?? []).map((ts, i) => ({
      timestamp: new Date(ts * 1000).toISOString(),
      value: ((history.equity?.[i]) ?? 0).toFixed(2),
    }));
    res.json({
      period,
      baseValue: (history.base_value ?? 0).toFixed(2),
      points,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch portfolio history");
    res.status(500).json({ error: "Failed to fetch portfolio history" });
  }
});

export default router;
