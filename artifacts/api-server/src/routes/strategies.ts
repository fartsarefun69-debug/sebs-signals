import { Router } from "express";
import { db, strategiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import type { StrategyCondition, StrategyAction } from "@workspace/db";
import { requireDeveloper } from "../middlewares/auth";

const router = Router();

router.use("/strategies", requireDeveloper);

router.get("/strategies", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(strategiesTable)
      .orderBy(desc(strategiesTable.createdAt));
    res.json(rows.map(mapStrategy));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch strategies");
    res.status(500).json({ error: "Failed to fetch strategies" });
  }
});

router.post("/strategies", async (req, res) => {
  try {
    const body = req.body as {
      name: string;
      symbol: string;
      assetType?: string;
      direction?: string;
      conditions: StrategyCondition[];
      action: StrategyAction;
      notes?: string;
    };

    if (!body.name || !body.symbol || !body.conditions?.length || !body.action) {
      res.status(400).json({ error: "name, symbol, conditions, and action are required" });
      return;
    }

    const [row] = await db
      .insert(strategiesTable)
      .values({
        name: body.name,
        symbol: body.symbol.toUpperCase(),
        assetType: body.assetType || "stock",
        direction: body.direction || "long",
        status: "active",
        conditions: body.conditions,
        action: body.action,
        notes: body.notes || null,
      })
      .returning();

    res.status(201).json(mapStrategy(row));
  } catch (err) {
    req.log.error({ err }, "Failed to create strategy");
    res.status(500).json({ error: "Failed to create strategy" });
  }
});

router.get("/strategies/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [row] = await db
      .select()
      .from(strategiesTable)
      .where(eq(strategiesTable.id, id));
    if (!row) {
      res.status(404).json({ error: "Strategy not found" });
      return;
    }
    res.json(mapStrategy(row));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch strategy");
    res.status(500).json({ error: "Failed to fetch strategy" });
  }
});

router.patch("/strategies/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = req.body as Partial<{
      name: string;
      symbol: string;
      assetType: string;
      direction: string;
      conditions: StrategyCondition[];
      action: StrategyAction;
      notes: string;
    }>;

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.name !== undefined) updates.name = body.name;
    if (body.symbol !== undefined) updates.symbol = body.symbol.toUpperCase();
    if (body.assetType !== undefined) updates.assetType = body.assetType;
    if (body.direction !== undefined) updates.direction = body.direction;
    if (body.conditions !== undefined) updates.conditions = body.conditions;
    if (body.action !== undefined) updates.action = body.action;
    if (body.notes !== undefined) updates.notes = body.notes;

    const [row] = await db
      .update(strategiesTable)
      .set(updates)
      .where(eq(strategiesTable.id, id))
      .returning();

    if (!row) {
      res.status(404).json({ error: "Strategy not found" });
      return;
    }
    res.json(mapStrategy(row));
  } catch (err) {
    req.log.error({ err }, "Failed to update strategy");
    res.status(500).json({ error: "Failed to update strategy" });
  }
});

router.delete("/strategies/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const deleted = await db
      .delete(strategiesTable)
      .where(eq(strategiesTable.id, id))
      .returning();
    if (!deleted.length) {
      res.status(404).json({ error: "Strategy not found" });
      return;
    }
    res.json({ success: true, message: "Strategy deleted" });
  } catch (err) {
    req.log.error({ err }, "Failed to delete strategy");
    res.status(500).json({ error: "Failed to delete strategy" });
  }
});

router.post("/strategies/:id/toggle", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [current] = await db
      .select()
      .from(strategiesTable)
      .where(eq(strategiesTable.id, id));

    if (!current) {
      res.status(404).json({ error: "Strategy not found" });
      return;
    }

    const newStatus = current.status === "active" ? "paused" : "active";
    const [row] = await db
      .update(strategiesTable)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(strategiesTable.id, id))
      .returning();

    res.json(mapStrategy(row));
  } catch (err) {
    req.log.error({ err }, "Failed to toggle strategy");
    res.status(500).json({ error: "Failed to toggle strategy" });
  }
});

function mapStrategy(row: typeof strategiesTable.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    symbol: row.symbol,
    assetType: row.assetType,
    direction: row.direction,
    status: row.status,
    conditions: row.conditions as StrategyCondition[],
    action: row.action as StrategyAction,
    notes: row.notes,
    tradesExecuted: row.tradesExecuted,
    lastTriggeredAt: row.lastTriggeredAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export default router;
