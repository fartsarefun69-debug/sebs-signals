import { pgTable, serial, text, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { strategiesTable } from "./strategies";

export const tradeLogTable = pgTable("trade_log", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  assetType: text("asset_type").notNull(),
  side: text("side").notNull(),
  qty: numeric("qty").notNull(),
  price: numeric("price"),
  orderType: text("order_type").notNull(),
  status: text("status").notNull(),
  alpacaOrderId: text("alpaca_order_id"),
  strategyId: integer("strategy_id").references(() => strategiesTable.id),
  errorMessage: text("error_message"),
  executedAt: timestamp("executed_at").notNull().defaultNow(),
});

export const insertTradeLogSchema = createInsertSchema(tradeLogTable).omit({ id: true, executedAt: true });
export type InsertTradeLog = z.infer<typeof insertTradeLogSchema>;
export type TradeLog = typeof tradeLogTable.$inferSelect;
