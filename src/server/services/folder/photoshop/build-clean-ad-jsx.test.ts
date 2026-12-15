import { describe, expect, it } from "vitest";
import { buildCleanPsdAdJsx } from "./build-clean-ad-jsx";

describe("buildCleanPsdAdJsx", () => {
	it("生成符合 Photoshop ES3 ExtendScript 规范的脚本（不含 ES6+ 语法）", () => {
		const jsx = buildCleanPsdAdJsx(["Logo", "  logo  ", "千图网二维码"], [{ ori: "千图", dst: "小夕" }]);

		expect(jsx).not.toMatch(/\bconst\s+/);
		expect(jsx).not.toMatch(/\blet\s+/);
		expect(jsx).not.toContain("=>");
		expect(jsx).not.toContain("replaceAll");
		expect(jsx).not.toContain("JSON.stringify");
		expect(jsx).toContain("suspendHistory");
	});

	it("对广告图层黑名单去重并统一转小写，规则正确转大小写", () => {
		const jsx = buildCleanPsdAdJsx(["LOGO", "logo", "  包图二维码  ", ""], [{ ori: "588ku", dst: "XiaoXiSC" }]);

		expect(jsx).toContain('{"logo":true,"包图二维码":true}');
		expect(jsx).toContain('[{"ori":"588KU","dst":"xiaoxisc"}]');
	});
});
