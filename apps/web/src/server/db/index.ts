import fs from "node:fs";
import path from "node:path";
import { type Client, createClient } from "@libsql/client";
import { count } from "drizzle-orm";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { adlayerNames as defaultAdLayerNames, psAdLayerNameReplayceList } from "#/config/photoshop-rules";
import * as schema from "./schema";

const SQLITE_DB_URL = "file:./data/app.db";

export type AppSqliteDb = LibSQLDatabase<typeof schema>;

function ensureSqliteDirectory(dbUrl: string) {
	if (!dbUrl.startsWith("file:")) return;
	const filePath = dbUrl.slice("file:".length);
	if (!filePath || filePath === ":memory:") return;
	const dir = path.dirname(path.resolve(process.cwd(), filePath));
	if (!fs.existsSync(dir)) {
		fs.mkdirSync(dir, { recursive: true });
	}
}

export function createSqliteConnection(dbUrl: string): { client: Client; db: AppSqliteDb } {
	ensureSqliteDirectory(dbUrl);
	const client = createClient({ url: dbUrl });
	const db = drizzle(client, { schema });
	return { client, db };
}

export async function initializeSqliteSchema(
	client: Client,
	db: AppSqliteDb,
	options: { seedDefaults?: boolean } = {},
) {
	await client.executeMultiple(`
		CREATE TABLE IF NOT EXISTS ad_layer_names (
			id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
			name TEXT NOT NULL,
			normalized_name TEXT NOT NULL UNIQUE,
			enabled INTEGER NOT NULL DEFAULT 1,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		);
		CREATE TABLE IF NOT EXISTS ad_text_replacements (
			id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
			ori TEXT NOT NULL UNIQUE,
			dst TEXT NOT NULL,
			enabled INTEGER NOT NULL DEFAULT 1,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		);
	`);

	if (options.seedDefaults === false) return;

	const [{ value: layerCount }] = await db.select({ value: count() }).from(schema.adLayerNames);
	if (layerCount === 0) {
		const seen = new Set<string>();
		const rows: { name: string; normalizedName: string; enabled: boolean }[] = [];
		for (const rawName of defaultAdLayerNames) {
			const trimmed = rawName.trim();
			const normalized = trimmed.toLowerCase();
			if (!normalized || seen.has(normalized)) continue;
			seen.add(normalized);
			rows.push({ name: trimmed, normalizedName: normalized, enabled: true });
		}
		if (rows.length > 0) {
			await db.insert(schema.adLayerNames).values(rows).onConflictDoNothing();
		}
	}

	const [{ value: replaceCount }] = await db.select({ value: count() }).from(schema.adTextReplacements);
	if (replaceCount === 0) {
		const seenOri = new Set<string>();
		const rows: { ori: string; dst: string; enabled: boolean }[] = [];
		for (const item of psAdLayerNameReplayceList) {
			const ori = item.ori.trim();
			const dst = item.dst.trim();
			if (!ori || seenOri.has(ori.toLowerCase())) continue;
			seenOri.add(ori.toLowerCase());
			rows.push({ ori, dst, enabled: true });
		}
		if (rows.length > 0) {
			await db.insert(schema.adTextReplacements).values(rows).onConflictDoNothing();
		}
	}
}

const defaultConn = createSqliteConnection(SQLITE_DB_URL);

export const sqliteClient = defaultConn.client;
export const db = defaultConn.db;

let initPromise: Promise<void> | null = null;

export function ensureDbReady(): Promise<void> {
	if (!initPromise) {
		initPromise = initializeSqliteSchema(sqliteClient, db, { seedDefaults: true }).catch((err) => {
			initPromise = null;
			throw err;
		});
	}
	return initPromise;
}
