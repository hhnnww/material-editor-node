/* ExtendScript ES3 JSON serialization helpers for CEP bridge */
(function () {
	function escapeStr(str) {
		return String(str)
			.replace(/\\/g, "\\\\")
			.replace(/"/g, '\\"')
			.replace(/\r/g, "\\r")
			.replace(/\n/g, "\\n")
			.replace(/\t/g, "\\t");
	}

	function stringify(val) {
		if (val === null || val === undefined) {
			return "null";
		}
		var t = typeof val;
		if (t === "boolean") {
			return val ? "true" : "false";
		}
		if (t === "number") {
			return isFinite(val) ? String(val) : "null";
		}
		if (t === "string") {
			return '"' + escapeStr(val) + '"';
		}
		if (val instanceof Array) {
			var arrParts = [];
			for (var i = 0; i < val.length; i++) {
				arrParts.push(stringify(val[i]));
			}
			return "[" + arrParts.join(",") + "]";
		}
		if (t === "object") {
			var objParts = [];
			for (var k in val) {
				if (val.hasOwnProperty(k) && val[k] !== undefined) {
					objParts.push('"' + escapeStr(k) + '":' + stringify(val[k]));
				}
			}
			return "{" + objParts.join(",") + "}";
		}
		return "null";
	}

	$._MATERIAL_CEP_UTIL = {
		stringify: stringify,
		ok: function (message, data) {
			return stringify({
				ok: true,
				message: message || "操作完成",
				data: data || null
			});
		},
		err: function (message, errorObj) {
			var detail = "";
			if (errorObj) {
				detail = errorObj.message ? String(errorObj.message) : String(errorObj);
			}
			var fullMsg = detail ? message + "：" + detail : message;
			return stringify({
				ok: false,
				message: fullMsg,
				data: null
			});
		}
	};
})();
