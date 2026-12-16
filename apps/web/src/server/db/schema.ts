import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const adLayerNames = sqliteTable("ad_layer_names", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	name: text("name").notNull(),
	normalizedName: text("normalized_name").notNull().unique(),
	enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
	createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
	updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const adTextReplacements = sqliteTable("ad_text_replacements", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	ori: text("ori").notNull().unique(),
	dst: text("dst").notNull(),
	enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
	createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
	updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type AdLayerNameRow = typeof adLayerNames.$inferSelect;
export type AdTextReplacementRow = typeof adTextReplacements.$inferSelect;
