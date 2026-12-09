import { db, strategiesTable, tradeLogTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { getCurrentPrice, placeAlpacaOrder } from "./alpaca";
import { logger } from "./logger";
import type { StrategyCondition, StrategyAction } from "@workspace/db";

const INTERVAL_MS = 60_000; // 1 minute

let engineTimer: ReturnType<typeof setInterval> | null = null;

export function startStrategyEngine() {
  logger.info("Strategy engine starting");
  runCycle().catch((err) => logger.error({ err }, "Strategy engine error on start"));
  engineTimer = setInterval(() => {
    runCycle().catch((err) => logger.error({ err }, "Strategy engine cycle error"));
  }, INTERVAL_MS);
}

export function stopStrategyEngine() {
  if (engineTimer) {
    clearInterval(engineTimer);
    engineTimer = null;
    logger.info("Strategy engine stopped");
  }
}

async function runCycle() {
  const strategies = await db
    .select()
    .from(strategiesTable)
    .where(eq(strategiesTable.status, "active"));

  if (!strategies.length) return;

  await Promise.allSettled(strategies.map(processStrategy));
}

async function processStrategy(strategy: typeof strategiesTable.$inferSelect) {
  try {
    const price = await getCurrentPrice(strategy.symbol, strategy.assetType);
    const conditions = strategy.conditions as StrategyCondition[];
    const action = strategy.action as StrategyAction;

    const triggered = evaluateConditions(conditions, price);
    if (!triggered) return;

    logger.info(
      { strategyId: strategy.id, symbol: strategy.symbol, price },
      "Strategy conditions met, executing trade"
    );

    await executeTrade(strategy, action, price);

    await db
      .update(strategiesTable)
      .set({
        tradesExecuted: sql`${strategiesTable.tradesExecuted} + 1`,
        lastTriggeredAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(strategiesTable.id, strategy.id));
  } catch (err) {
    logger.error({ err, strategyId: strategy.id }, "Error processing strategy");
  }
}

function evaluateConditions(conditions: StrategyCondition[], currentPrice: number): boolean {
  if (!conditions.length) return false;
  return conditions.every((cond) => evaluateCondition(cond, currentPrice));
}

function evaluateCondition(cond: StrategyCondition, price: number): boolean {
  const value = cond.value ?? 0;
  switch (cond.type) {
    case "price_above":
      return price > value;
    case "price_below":
      return price < value;
    case "stop_loss":
      // value is % drop from entry — we can't evaluate without position data here
      // so we pass it through as a manual reminder (user sets it up via broker)
      return false;
    case "take_profit":
      // same — broker-managed
      return false;
    case "rsi_oversold":
    case "rsi_overbought":
    case "ma_crossover_bullish":
    case "ma_crossover_bearish":
      // Advanced conditions — pass for now; real implementation needs bar history
      return false;
    default:
      return false;
  }
}

async function executeTrade(
  strategy: typeof strategiesTable.$inferSelect,
  action: StrategyAction,
  currentPrice: number
) {
  let qty: number;
  if (action.quantityType === "fixed") {
    qty = action.quantity;
  } else {
    // percentage_of_cash: fetch account buying power
    qty = Math.floor(action.quantity / currentPrice);
    if (qty < 1) qty = 1;
  }

  let alpacaOrderId: string | null = null;
  let status: "filled" | "pending" | "failed" = "pending";
  let price: string | null = null;
  let errorMessage: string | null = null;

  try {
    const order = await placeAlpacaOrder({
      symbol: strategy.symbol,
      qty: String(qty),
      side: action.side,
      type: action.orderType,
      time_in_force: strategy.assetType === "crypto" ? "gtc" : "day",
      ...(action.orderType === "limit" && action.limitPrice
        ? { limit_price: String(action.limitPrice) }
        : {}),
    });
    alpacaOrderId = order.id;
    status = order.status === "filled" ? "filled" : "pending";
    price = order.filled_avg_price;
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : "Order failed";
    status = "failed";
    logger.error({ err, strategyId: strategy.id }, "Trade execution failed");
  }

  await db.insert(tradeLogTable).values({
    symbol: strategy.symbol,
    assetType: strategy.assetType,
    side: action.side,
    qty: String(qty),
    price,
    orderType: action.orderType,
    status,
    alpacaOrderId,
    strategyId: strategy.id,
    errorMessage,
  });
}
