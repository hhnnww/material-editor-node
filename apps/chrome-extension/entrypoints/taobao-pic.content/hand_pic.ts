export interface TaobaoImageItem {
	num: number | null;
	name: string;
	img: string;
	thumb: string;
}

interface ParsedImageName {
	prefix: string;
	num: number;
}

export function parseImageName(name: string): ParsedImageName | null {
	const parts = name.split("_");
	if (parts.length < 2) {
		return null;
	}
	const prefix = parts[0].trim();
	const rawNum = parts[1].split(".")[0];
	const parsed = Number.parseInt(rawNum, 10);
	if (!prefix || Number.isNaN(parsed) || parsed < 1) {
		return null;
	}
	return { prefix, num: parsed };
}

export function parseImageNum(name: string): number | null {
	return parseImageName(name)?.num ?? null;
}

export function getTaobaoImageList(): TaobaoImageItem[] {
	const piclist = document.querySelectorAll(".items .item");
	const numberedList: TaobaoImageItem[] = [];
	const unnumberedList: TaobaoImageItem[] = [];
	const seenNums = new Set<number>();

	let targetPrefix: string | null = null;
	let seenOne = false;
	let maxNum = 0;

	for (const pic of piclist) {
		const imgEle = pic.querySelector("img");
		const thumbUrl = imgEle?.getAttribute("src")?.trim();
		const imgUrl = thumbUrl?.replace("_100x100", "");
		const nameEle = pic.querySelector(".name");
		const name = nameEle?.textContent?.trim();

		if (!name || !imgUrl || !thumbUrl) {
			continue;
		}

		const parsed = parseImageName(name);
		if (!parsed) {
			if (!seenOne) {
				unnumberedList.push({
					num: null,
					name,
					img: imgUrl,
					thumb: thumbUrl,
				});
			}
			continue;
		}

		if (targetPrefix === null) {
			targetPrefix = parsed.prefix;
		} else if (parsed.prefix !== targetPrefix) {
			// 跳过不同前缀的图片（例如 st_1.jpg），避免干扰当前批次（例如 xq_*）
			continue;
		}

		// 遇到相同编号，说明已经扫描到上一批历史图片，停止收集
		if (seenNums.has(parsed.num)) {
			break;
		}

		// 遇到 1 之后，若出现大于当前批次最大编号的图（非紧邻顺延），说明进入更早批次
		if (seenOne && parsed.num > maxNum && parsed.num !== maxNum + 1) {
			break;
		}

		seenNums.add(parsed.num);
		if (parsed.num > maxNum) {
			maxNum = parsed.num;
		}
		if (parsed.num === 1) {
			seenOne = true;
		}

		numberedList.push({
			num: parsed.num,
			name,
			img: imgUrl,
			thumb: thumbUrl,
		});
	}

	numberedList.sort((a, b) => (a.num ?? 0) - (b.num ?? 0));
	return [...numberedList, ...unnumberedList];
}

export function buildDetailHtml(images: TaobaoImageItem[]): string {
	let text = `<div class="dm_module" data-id="11286177" data-title="会员免费" id="ids-module-11286177">
<p><a data-spm-anchor-id="a2126o.11854294.0.0" href="https://item.taobao.com/item.htm?id=669741402774" target="_blank"><img data-spm-anchor-id="a2126o.11854294.0.i4.39c14831lYQ9jY" src="https://img.alicdn.com/imgextra/i4/862322326/O1CN010fYimm1T3MGpxFKsf_!!862322326.png" /></a></p>
</div>`;

	for (const item of images) {
		text += `<img src="${item.img}" alt="" />`;
	}

	text += `<div class="dm_module" data-id="11715980" data-title="查看更多" id="ids-module-11715980">
<p><img align="absmiddle" src="https://img.alicdn.com/imgextra/i1/862322326/O1CN0186snmc1T3MGobZ9lu_!!862322326.png" style="max-width:750px;" /></p>
</div>`;

	return text;
}

export async function copyTaobaoDetailHtml(
	images?: TaobaoImageItem[],
): Promise<string> {
	const list = images ?? getTaobaoImageList();
	console.log(list);
	const text = buildDetailHtml(list);

	await navigator.clipboard.writeText(text);
	await browser.runtime.sendMessage({
		type: "copy_taobao_pic",
	});
	return text;
}

export async function handPic(): Promise<string> {
	return copyTaobaoDetailHtml();
}
