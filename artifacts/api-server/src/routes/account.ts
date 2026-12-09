import { Router } from "express";
import { getAlpacaAccount } from "../lib/alpaca";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/account", requireAuth, async (req, res) => {
  try {
    const acct = await getAlpacaAccount();
    res.json({
      id: acct.id,
      status: acct.status,
      currency: acct.currency,
      buyingPower: acct.buying_power,
      cash: acct.cash,
      portfolioValue: acct.portfolio_value,
      equity: acct.equity,
      lastEquity: acct.last_equity,
      longMarketValue: acct.long_market_value,
      shortMarketValue: acct.short_market_value,
      tradingBlocked: acct.trading_blocked,
      accountBlocked: acct.account_blocked,
      patternDayTrader: acct.pattern_day_trader,
      daytradeCount: acct.daytrade_count,
      daytradeEnabled: !acct.trading_blocked,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch account");
    res.status(500).json({ error: "Failed to fetch account from Alpaca" });
  }
});

export default router;
