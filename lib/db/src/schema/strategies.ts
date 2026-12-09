import { pgTable, serial, text, integer, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export type StrategyCondition = {
  type: "price_above" | "price_below" | "stop_loss" | "take_profit" | "rsi_oversold" | "rsi_overbought" | "ma_crossover_bullish" | "ma_crossover_bearish";
  value?: number | null;
  period?: number | null;
};

export type StrategyAction = {
  side: "buy" | "sell";
  orderType: "market" | "limit";
  quantityType: "fixed" | "percentage_of_cash";
  quantity: number;
  limitPrice?: number | null;
};

export const strategiesTable = pgTable("strategies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  assetType: text("asset_type").notNull(),
  direction: text("direction").notNull().default("long"),
  status: text("status").notNull().default("active"),
  conditions: json("conditions").notNull().$type<StrategyCondition[]>(),
  action: json("action").notNull().$type<StrategyAction>(),
  notes: text("notes"),
  tradesExecuted: integer("trades_executed").notNull().default(0),
  lastTriggeredAt: timestamp("last_triggered_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStrategySchema = createInsertSchema(strategiesTable).omit({
  id: true,
  tradesExecuted: true,
  lastTriggeredAt: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertStrategy = z.infer<typeof insertStrategySchema>;
export type Strategy = typeof strategiesTable.$inferSelect;
