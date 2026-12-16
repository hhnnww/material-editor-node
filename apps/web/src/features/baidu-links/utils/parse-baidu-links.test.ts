import { describe, expect, it } from "vitest";
import { parseBaiduLinks } from "./parse-baidu-links";

const SAMPLE_TEXT = `
zhang15603083564:可安
2026-12-07 21:40:06
==

您好！您的NO:05322订单已送达!
订单5127460959537000106

通过网盘分享的文件：05322
链接: https://pan.baidu.com/s/1sZhCC3CzLbiqTV7TrXgqRw?pwd=HJSC 
提取码: HJSC 


9.9元加入会员！免费下载全店素材！永久有效！
https://item.taobao.com/item.htm?id=612517693231&mi_id=0000A4OFQdcGvDDNXpXozSaBPPGqhkDGHxvKgkzsdDl4J6s&spm=a21xtw.29178619.0.0&xxc=shop

zhang15603083564:可安
2026-12-07 21:40:10
==

您好！您的NO:05330订单已送达!
订单5127460959537000106

通过网盘分享的文件：05330
链接: https://pan.baidu.com/s/19M32hC8lg_hKikt1o5JGvg?pwd=HJSC 
提取码: HJSC 

https://item.taobao.com/item.htm?id=612517693231

zhang15603083564:可安
2026-12-07 21:40:13
==

您好！您的NO:05335订单已送达!
订单5127460959537000106

通过网盘分享的文件：05335
链接: https://pan.baidu.com/s/1nwjCcL8VFD6JS-sPkHvKbg?pwd=HJSC 
提取码: HJSC 

zhang15603083564:可安
2026-12-07 21:40:16
==

您好！您的NO:05353订单已送达!
订单5127460959537000106

通过网盘分享的文件：05353
链接: https://pan.baidu.com/s/12Zw1Z9PU1l06_1AcM8nRnw?pwd=HJSC 
提取码: HJSC 
`;

describe("parseBaiduLinks", () => {
	it("从样本聊天记录中精准提取 4 条百度网盘链接并忽略淘宝链接", () => {
		const items = parseBaiduLinks(SAMPLE_TEXT);
		expect(items).toHaveLength(4);
		expect(items.map((i) => i.title)).toEqual(["05322", "05330", "05335", "05353"]);
		expect(items.map((i) => i.pwd)).toEqual(["HJSC", "HJSC", "HJSC", "HJSC"]);
		expect(items[0]?.url).toBe("https://pan.baidu.com/s/1sZhCC3CzLbiqTV7TrXgqRw?pwd=HJSC");
		expect(items.every((i) => i.url.startsWith("https://pan.baidu.com/"))).toBe(true);
	});

	it("当链接缺少 pwd 参数时自动从下一行提取码补全并去重", () => {
		const text = `
通过网盘分享的文件：测试素材
链接: https://pan.baidu.com/s/1abcdefg12345
提取码: ab12

重复链接: https://pan.baidu.com/s/1abcdefg12345?pwd=ab12
`;
		const items = parseBaiduLinks(text);
		expect(items).toHaveLength(1);
		expect(items[0]?.title).toBe("测试素材");
		expect(items[0]?.pwd).toBe("ab12");
		expect(items[0]?.url).toBe("https://pan.baidu.com/s/1abcdefg12345?pwd=ab12");
	});
});
