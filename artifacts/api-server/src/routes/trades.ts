import { Router } from "express";
import { db, tradeLogTable, strategiesTable } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import { placeAlpacaOrder } from "../lib/alpaca";
import type { PlaceOrderParams } from "../lib/alpaca";
import { requireAuth, requireDeveloper } from "../middlewares/auth";

const router = Router();

router.get("/trades", requireAuth, async (req, res) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || "50")), 200);
    const symbol = req.query.symbol ? String(req.query.symbol).toUpperCase() : undefined;

    let query = db
      .select({
        id: tradeLogTable.id,
        symbol: tradeLogTable.symbol,
        assetType: tradeLogTable.assetType,
        side: tradeLogTable.side,
        qty: tradeLogTable.qty,
        price: tradeLogTable.price,
        orderType: tradeLogTable.orderType,
        status: tradeLogTable.status,
        alpacaOrderId: tradeLogTable.alpacaOrderId,
        strategyId: tradeLogTable.strategyId,
        strategyName: strategiesTable.name,
        errorMessage: tradeLogTable.errorMessage,
        executedAt: tradeLogTable.executedAt,
      })
      .from(tradeLogTable)
      .leftJoin(strategiesTable, eq(tradeLogTable.strategyId, strategiesTable.id))
      .orderBy(desc(tradeLogTable.executedAt))
      .limit(limit);

    if (symbol) {
      query = query.where(eq(tradeLogTable.symbol, symbol)) as typeof query;
    }

    const rows = await query;
    res.json(
      rows.map((r) => ({
        id: r.id,
        symbol: r.symbol,
        assetType: r.assetType,
        side: r.side,
        qty: r.qty,
        price: r.price ?? null,
        orderType: r.orderType,
        status: r.status,
        alpacaOrderId: r.alpacaOrderId ?? null,
        strategyId: r.strategyId ?? null,
        strategyName: r.strategyName ?? null,
        errorMessage: r.errorMessage ?? null,
        executedAt: r.executedAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to fetch trades");
    res.status(500).json({ error: "Failed to fetch trades" });
  }
});

router.get("/trades/stats", requireAuth, async (req, res) => {
  try {
    const [totals] = await db
      .select({ total: count() })
      .from(tradeLogTable);

    const [successful] = await db
      .select({ total: count() })
      .from(tradeLogTable)
      .where(eq(tradeLogTable.status, "filled"));

    const [failed] = await db
      .select({ total: count() })
      .from(tradeLogTable)
      .where(eq(tradeLogTable.status, "failed"));

    const [buys] = await db
      .select({ total: count() })
      .from(tradeLogTable)
      .where(eq(tradeLogTable.side, "buy"));

    const [sells] = await db
      .select({ total: count() })
      .from(tradeLogTable)
      .where(eq(tradeLogTable.side, "sell"));

    const recentRows = await db
      .selectDistinct({ symbol: tradeLogTable.symbol })
      .from(tradeLogTable)
      .orderBy(desc(tradeLogTable.executedAt))
      .limit(5);

    res.json({
      totalTrades: totals.total,
      successfulTrades: successful.total,
      failedTrades: failed.total,
      totalBuys: buys.total,
      totalSells: sells.total,
      recentSymbols: recentRows.map((r) => r.symbol),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch trade stats");
    res.status(500).json({ error: "Failed to fetch trade stats" });
  }
});

router.post("/trades", requireDeveloper, async (req, res) => {
  try {
    const body = req.body as {
      symbol: string;
      assetType?: string;
      side: "buy" | "sell";
      orderType?: "market" | "limit";
      qty: number;
      limitPrice?: number;
    };

    if (!body.symbol || !body.side || !body.qty) {
      res.status(400).json({ error: "symbol, side, and qty are required" });
      return;
    }

    const symbol = body.symbol.toUpperCase();
    const assetType = body.assetType || "stock";
    const orderType = body.orderType || "market";

    const orderParams: PlaceOrderParams = {
      symbol,
      qty: String(body.qty),
      side: body.side,
      type: orderType,
      time_in_force: assetType === "crypto" ? "gtc" : "day",
    };

    if (orderType === "limit" && body.limitPrice) {
      orderParams.limit_price = String(body.limitPrice);
    }

    let alpacaOrderId: string | null = null;
    let status: "filled" | "pending" | "failed" = "pending";
    let errorMessage: string | null = null;
    let price: string | null = null;

    try {
      const order = await placeAlpacaOrder(orderParams);
      alpacaOrderId = order.id;
      status = order.status === "filled" ? "filled" : "pending";
      price = order.filled_avg_price;
    } catch (alpacaErr) {
      errorMessage = alpacaErr instanceof Error ? alpacaErr.message : "Order placement failed";
      status = "failed";
    }

    const [trade] = await db
      .insert(tradeLogTable)
      .values({
        symbol,
        assetType,
        side: body.side,
        qty: String(body.qty),
        price,
        orderType,
        status,
        alpacaOrderId,
        strategyId: null,
        errorMessage,
      })
      .returning();

    if (status === "failed") {
      res.status(400).json({
        id: trade.id,
        symbol: trade.symbol,
        assetType: trade.assetType,
        side: trade.side,
        qty: trade.qty,
        price: null,
        orderType: trade.orderType,
        status: trade.status,
        alpacaOrderId: null,
        strategyId: null,
        strategyName: null,
        errorMessage,
        executedAt: trade.executedAt.toISOString(),
      });
      return;
    }

    res.status(201).json({
      id: trade.id,
      symbol: trade.symbol,
      assetType: trade.assetType,
      side: trade.side,
      qty: trade.qty,
      price: trade.price ?? null,
      orderType: trade.orderType,
      status: trade.status,
      alpacaOrderId: trade.alpacaOrderId ?? null,
      strategyId: null,
      strategyName: null,
      errorMessage: null,
      executedAt: trade.executedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to execute trade");
    res.status(500).json({ error: "Failed to execute trade" });
  }
});

export default router;
