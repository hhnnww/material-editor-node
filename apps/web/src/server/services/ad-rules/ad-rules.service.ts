import { desc, eq, inArray, sql } from "drizzle-orm";
import { type AppSqliteDb, db as defaultDb, ensureDbReady } from "#/server/db";
import {
	type AdLayerNameRow,
	type AdTextReplacementRow,
	adLayerNames,
	adTextReplacements,
} from "#/server/db/schema";

async function resolveDb(customDb?: AppSqliteDb): Promise<AppSqliteDb> {
	if (customDb) return customDb;
	await ensureDbReady();
	return defaultDb;
}

export async function listAdLayerNames(customDb?: AppSqliteDb): Promise<AdLayerNameRow[]> {
	const db = await resolveDb(customDb);
	return db.select().from(adLayerNames).orderBy(desc(adLayerNames.id));
}

export async function createAdLayerName(
	input: { name: string; enabled?: boolean },
	customDb?: AppSqliteDb,
): Promise<AdLayerNameRow> {
	const db = await resolveDb(customDb);
	const trimmed = input.name.trim();
	const normalizedName = trimmed.toLowerCase();
	if (!trimmed) {
		throw new Error("广告图层名称不能为空");
	}

	const existing = await db
		.select()
		.from(adLayerNames)
		.where(eq(adLayerNames.normalizedName, normalizedName))
		.limit(1);
	if (existing.length > 0) {
		throw new Error(`广告图层名 "${trimmed}" 已存在`);
	}

	const [created] = await db
		.insert(adLayerNames)
		.values({
			name: trimmed,
			normalizedName,
			enabled: input.enabled ?? true,
		})
		.returning();

	return created;
}

export async function batchCreateAdLayerNames(
	names: string[],
	customDb?: AppSqliteDb,
): Promise<{ insertedCount: number; skippedCount: number }> {
	const db = await resolveDb(customDb);

	const uniqueMap = new Map<string, string>();
	for (const raw of names) {
		const trimmed = raw.trim();
		const normalized = trimmed.toLowerCase();
		if (!normalized) continue;
		if (!uniqueMap.has(normalized)) {
			uniqueMap.set(normalized, trimmed);
		}
	}

	if (uniqueMap.size === 0) {
		return { insertedCount: 0, skippedCount: 0 };
	}

	const existingRows = await db
		.select({ normalizedName: adLayerNames.normalizedName })
		.from(adLayerNames)
		.where(inArray(adLayerNames.normalizedName, Array.from(uniqueMap.keys())));
	const existingSet = new Set(existingRows.map((row) => row.normalizedName));

	const toInsert: { name: string; normalizedName: string; enabled: boolean }[] = [];
	for (const [normalizedName, name] of uniqueMap.entries()) {
		if (!existingSet.has(normalizedName)) {
			toInsert.push({ name, normalizedName, enabled: true });
		}
	}

	if (toInsert.length > 0) {
		await db.insert(adLayerNames).values(toInsert).onConflictDoNothing();
	}

	return {
		insertedCount: toInsert.length,
		skippedCount: uniqueMap.size - toInsert.length,
	};
}

export async function updateAdLayerName(
	input: { id: number; name?: string; enabled?: boolean },
	customDb?: AppSqliteDb,
): Promise<AdLayerNameRow> {
	const db = await resolveDb(customDb);
	const updates: Partial<typeof adLayerNames.$inferInsert> = {
		updatedAt: sql`CURRENT_TIMESTAMP` as unknown as string,
	};

	if (input.name !== undefined) {
		const trimmed = input.name.trim();
		const normalizedName = trimmed.toLowerCase();
		if (!trimmed) {
			throw new Error("广告图层名称不能为空");
		}
		const duplicate = await db
			.select()
			.from(adLayerNames)
			.where(eq(adLayerNames.normalizedName, normalizedName))
			.limit(1);
		if (duplicate.length > 0 && duplicate[0].id !== input.id) {
			throw new Error(`广告图层名 "${trimmed}" 已存在`);
		}
		updates.name = trimmed;
		updates.normalizedName = normalizedName;
	}

	if (input.enabled !== undefined) {
		updates.enabled = input.enabled;
	}

	const [updated] = await db.update(adLayerNames).set(updates).where(eq(adLayerNames.id, input.id)).returning();
	if (!updated) {
		throw new Error("未找到对应的广告图层记录");
	}
	return updated;
}

export async function deleteAdLayerNames(ids: number[], customDb?: AppSqliteDb): Promise<{ deletedCount: number }> {
	if (ids.length === 0) return { deletedCount: 0 };
	const db = await resolveDb(customDb);
	const deleted = await db
		.delete(adLayerNames)
		.where(inArray(adLayerNames.id, ids))
		.returning({ id: adLayerNames.id });
	return { deletedCount: deleted.length };
}

export async function listAdTextReplacements(customDb?: AppSqliteDb): Promise<AdTextReplacementRow[]> {
	const db = await resolveDb(customDb);
	return db.select().from(adTextReplacements).orderBy(desc(adTextReplacements.id));
}

export async function createAdTextReplacement(
	input: { ori: string; dst: string; enabled?: boolean },
	customDb?: AppSqliteDb,
): Promise<AdTextReplacementRow> {
	const db = await resolveDb(customDb);
	const ori = input.ori.trim();
	const dst = input.dst.trim();
	if (!ori) {
		throw new Error("原关键词不能为空");
	}

	const existing = await db.select().from(adTextReplacements).where(eq(adTextReplacements.ori, ori)).limit(1);
	if (existing.length > 0) {
		throw new Error(`替换关键词 "${ori}" 已存在`);
	}

	const [created] = await db
		.insert(adTextReplacements)
		.values({
			ori,
			dst,
			enabled: input.enabled ?? true,
		})
		.returning();
	return created;
}

export async function updateAdTextReplacement(
	input: { id: number; ori?: string; dst?: string; enabled?: boolean },
	customDb?: AppSqliteDb,
): Promise<AdTextReplacementRow> {
	const db = await resolveDb(customDb);
	const updates: Partial<typeof adTextReplacements.$inferInsert> = {
		updatedAt: sql`CURRENT_TIMESTAMP` as unknown as string,
	};

	if (input.ori !== undefined) {
		const ori = input.ori.trim();
		if (!ori) {
			throw new Error("原关键词不能为空");
		}
		const duplicate = await db.select().from(adTextReplacements).where(eq(adTextReplacements.ori, ori)).limit(1);
		if (duplicate.length > 0 && duplicate[0].id !== input.id) {
			throw new Error(`替换关键词 "${ori}" 已存在`);
		}
		updates.ori = ori;
	}

	if (input.dst !== undefined) {
		updates.dst = input.dst.trim();
	}

	if (input.enabled !== undefined) {
		updates.enabled = input.enabled;
	}

	const [updated] = await db
		.update(adTextReplacements)
		.set(updates)
		.where(eq(adTextReplacements.id, input.id))
		.returning();
	if (!updated) {
		throw new Error("未找到对应的文字替换规则");
	}
	return updated;
}

export async function deleteAdTextReplacement(id: number, customDb?: AppSqliteDb): Promise<{ deletedCount: number }> {
	const db = await resolveDb(customDb);
	const deleted = await db
		.delete(adTextReplacements)
		.where(eq(adTextReplacements.id, id))
		.returning({ id: adTextReplacements.id });
	return { deletedCount: deleted.length };
}

export async function getActiveAdLayerNames(customDb?: AppSqliteDb): Promise<string[]> {
	const db = await resolveDb(customDb);
	const rows = await db
		.select({ name: adLayerNames.name })
		.from(adLayerNames)
		.where(eq(adLayerNames.enabled, true));
	return rows.map((row) => row.name);
}

export async function getActiveAdTextReplacements(customDb?: AppSqliteDb): Promise<{ ori: string; dst: string }[]> {
	const db = await resolveDb(customDb);
	return db
		.select({ ori: adTextReplacements.ori, dst: adTextReplacements.dst })
		.from(adTextReplacements)
		.where(eq(adTextReplacements.enabled, true));
}
