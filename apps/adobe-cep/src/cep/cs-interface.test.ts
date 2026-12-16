import { describe, expect, it } from "vitest";
import { buildHostCall, parseCepResult } from "./cs-interface";

describe("CEP bridge helpers", () => {
	it("builds ExtendScript host call with serialized arguments", () => {
		expect(buildHostCall("$._MATERIAL_CEP_PS", "exportPreviewPng", [2500, true, false, false])).toBe(
			"$._MATERIAL_CEP_PS.exportPreviewPng(2500, true, false, false)",
		);
		expect(buildHostCall("$._MATERIAL_CEP_AI", "addArtboardFromSelection")).toBe(
			"$._MATERIAL_CEP_AI.addArtboardFromSelection()",
		);
		expect(buildHostCall("$._MATERIAL_CEP_AI", "addArtboardFromSelection", [], "C:\\ext\\jsx\\host.jsx")).toBe(
			'$.evalFile("C:/ext/jsx/host.jsx"); $._MATERIAL_CEP_AI.addArtboardFromSelection()',
		);
	});

	it("parses structured JSON result from ExtendScript", () => {
		const res = parseCepResult<{ count: number }>('{"ok":true,"message":"已导出 3 个画板","data":{"count":3}}');
		expect(res.ok).toBe(true);
		expect(res.message).toBe("已导出 3 个画板");
		expect(res.data?.count).toBe(3);
	});

	it("handles EvalScript error string gracefully", () => {
		const res = parseCepResult("EvalScript error.");
		expect(res.ok).toBe(false);
		expect(res.message).toContain("ExtendScript");
	});
});
