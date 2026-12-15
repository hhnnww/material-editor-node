import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type AppSqliteDb, createSqliteConnection, initializeSqliteSchema } from "#/server/db";
import {
	batchCreateAdLayerNames,
	createAdLayerName,
	createAdTextReplacement,
	deleteAdLayerNames,
	deleteAdTextReplacement,
	getActiveAdLayerNames,
	getActiveAdTextReplacements,
	listAdLayerNames,
	listAdTextReplacements,
	updateAdLayerName,
	updateAdTextReplacement,
} from "./ad-rules.service";

describe("ad-rules.service (SQLite + Drizzle)", () => {
	let client: ReturnType<typeof createSqliteConnection>["client"];
	let db: AppSqliteDb;

	beforeEach(async () => {
		const conn = createSqliteConnection(":memory:");
		client = conn.client;
		db = conn.db;
		await initializeSqliteSchema(client, db, { seedDefaults: false });
	});

	afterEach(() => {
		client.close();
	});

	it("支持广告图层黑名单的增删改查、大小写去重与启用筛选", async () => {
		const created = await createAdLayerName({ name: "  Logo  " }, db);
		expect(created.name).toBe("Logo");
		expect(created.normalizedName).toBe("logo");
		expect(created.enabled).toBe(true);

		await expect(createAdLayerName({ name: "LOGO" }, db)).rejects.toThrow("已存在");

		const batchRes = await batchCreateAdLayerNames(["logo", "千图二维码", "包图水印", "千图二维码", ""], db);
		expect(batchRes).toEqual({ insertedCount: 2, skippedCount: 1 });

		const all = await listAdLayerNames(db);
		expect(all).toHaveLength(3);

		await updateAdLayerName({ id: created.id, enabled: false }, db);
		const active = await getActiveAdLayerNames(db);
		expect(active).toHaveLength(2);
		expect(active).not.toContain("Logo");

		const delRes = await deleteAdLayerNames([created.id], db);
		expect(delRes.deletedCount).toBe(1);
		expect(await listAdLayerNames(db)).toHaveLength(2);
	});

	it("支持文字关键词替换规则的增删改查与启用筛选", async () => {
		const rule = await createAdTextReplacement({ ori: "千图", dst: "小夕" }, db);
		expect(rule.ori).toBe("千图");
		expect(rule.dst).toBe("小夕");

		await updateAdTextReplacement({ id: rule.id, dst: "泡泡", enabled: true }, db);
		const active = await getActiveAdTextReplacements(db);
		expect(active).toEqual([{ ori: "千图", dst: "泡泡" }]);

		await updateAdTextReplacement({ id: rule.id, enabled: false }, db);
		expect(await getActiveAdTextReplacements(db)).toEqual([]);

		const delRes = await deleteAdTextReplacement(rule.id, db);
		expect(delRes.deletedCount).toBe(1);
		expect(await listAdTextReplacements(db)).toHaveLength(0);
	});
});
