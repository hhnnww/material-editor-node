export interface CodeBoundingBox {
	left: number;
	top: number;
	width: number;
	height: number;
	source: "qr" | "wxacode";
}

interface BullseyeHit {
	x: number;
	y: number;
	diameter: number;
}

interface BullseyeCluster {
	x: number;
	y: number;
	diameter: number;
	count: number;
}

/**
 * 构建二维积分图，用于 O(1) 局部均值自适应二值化
 */
function buildIntegralImage(gray: Uint8Array, width: number, height: number): Float64Array {
	const stride = width + 1;
	const integral = new Float64Array(stride * (height + 1));

	for (let y = 0; y < height; y++) {
		let rowSum = 0;
		const grayRow = y * width;
		const curRow = (y + 1) * stride;
		const prevRow = y * stride;
		for (let x = 0; x < width; x++) {
			rowSum += gray[grayRow + x];
			integral[curRow + x + 1] = integral[prevRow + x + 1] + rowSum;
		}
	}

	return integral;
}

/**
 * 使用局部均值自适应二值化，返回正向（深色前景）或反色（浅色前景）二值图
 */
function adaptiveBinarize(
	gray: Uint8Array,
	integral: Float64Array,
	width: number,
	height: number,
	inverted: boolean,
): Uint8Array {
	const binary = new Uint8Array(width * height);
	const stride = width + 1;
	const radius = Math.max(8, Math.min(32, Math.round(Math.min(width, height) / 36)));
	const thresholdDelta = 10;

	for (let y = 0; y < height; y++) {
		const y1 = Math.max(0, y - radius);
		const y2 = Math.min(height - 1, y + radius);
		const rowOffset = y * width;
		const r1 = y1 * stride;
		const r2 = (y2 + 1) * stride;

		for (let x = 0; x < width; x++) {
			const x1 = Math.max(0, x - radius);
			const x2 = Math.min(width - 1, x + radius);
			const area = (x2 - x1 + 1) * (y2 - y1 + 1);
			const sum = integral[r2 + x2 + 1] - integral[r1 + x2 + 1] - integral[r2 + x1] + integral[r1 + x1];
			const mean = sum / area;
			const val = gray[rowOffset + x];
			binary[rowOffset + x] = inverted ? (val > mean + thresholdDelta ? 1 : 0) : val < mean - thresholdDelta ? 1 : 0;
		}
	}

	return binary;
}

/**
 * 检查 5 段游程（前景-背景-前景-背景-前景）是否符合微信葵花码牛眼定位点比例（约 0.8:1.2:1:1.2:0.8）
 */
function matchesBullseyeRuns(r0: number, r1: number, r2: number, r3: number, r4: number, maxDiameter: number): boolean {
	if (r0 < 1 || r1 < 1 || r2 < 1 || r3 < 1 || r4 < 1) return false;

	const total = r0 + r1 + r2 + r3 + r4;
	if (total < 12 || total > maxDiameter) return false;

	// 外环与白环对称性检查
	if (Math.max(r0, r4) / Math.min(r0, r4) > 2.2) return false;
	if (Math.max(r1, r3) / Math.min(r1, r3) > 2.2) return false;

	const unit = total / 5;
	if (r0 < unit * 0.35 || r0 > unit * 1.45) return false;
	if (r4 < unit * 0.35 || r4 > unit * 1.45) return false;
	if (r1 < unit * 0.55 || r1 > unit * 1.95) return false;
	if (r3 < unit * 0.55 || r3 > unit * 1.95) return false;
	if (r2 < unit * 0.5 || r2 > unit * 2.1) return false;

	return true;
}

/**
 * 从中心点沿指定方向 (dx, dy) 正反向追踪 5 段游程，返回欧氏直径；不匹配返回 0
 */
function measureRayBullseye(
	binary: Uint8Array,
	width: number,
	height: number,
	cx: number,
	cy: number,
	dx: number,
	dy: number,
	maxSteps: number,
	maxDiameter: number,
): number {
	const centerVal = binary[cy * width + cx];
	if (centerVal !== 1) return 0;

	const traceSide = (sx: number, sy: number): [number, number, number] | null => {
		let c1 = 0;
		let c2 = 0;
		let c3 = 0;
		let step = 1;

		// 中心前景半段
		while (step <= maxSteps) {
			const x = cx + sx * step;
			const y = cy + sy * step;
			if (x < 0 || x >= width || y < 0 || y >= height) return null;
			if (binary[y * width + x] === 1) {
				c1++;
				step++;
			} else {
				break;
			}
		}

		// 中间背景环
		while (step <= maxSteps) {
			const x = cx + sx * step;
			const y = cy + sy * step;
			if (x < 0 || x >= width || y < 0 || y >= height) return null;
			if (binary[y * width + x] === 0) {
				c2++;
				step++;
			} else {
				break;
			}
		}
		if (c2 === 0) return null;

		// 外圈前景环
		while (step <= maxSteps) {
			const x = cx + sx * step;
			const y = cy + sy * step;
			if (x < 0 || x >= width || y < 0 || y >= height) return null;
			if (binary[y * width + x] === 1) {
				c3++;
				step++;
			} else {
				break;
			}
		}
		if (c3 === 0) return null;

		return [c1, c2, c3];
	};

	const pos = traceSide(dx, dy);
	if (!pos) return 0;
	const neg = traceSide(-dx, -dy);
	if (!neg) return 0;

	const r0 = neg[2];
	const r1 = neg[1];
	const r2 = neg[0] + 1 + pos[0];
	const r3 = pos[1];
	const r4 = pos[2];

	if (!matchesBullseyeRuns(r0, r1, r2, r3, r4, maxDiameter)) {
		return 0;
	}

	const stepLength = Math.hypot(dx, dy);
	return (r0 + r1 + r2 + r3 + r4) * stepLength;
}

/**
 * 扫描二值图中的所有候选圆形牛眼定位点
 */
function findCircularBullseyes(binary: Uint8Array, width: number, height: number): BullseyeCluster[] {
	const maxDiameter = Math.min(width, height) * 0.28;
	const hits: BullseyeHit[] = [];
	const rowStep = height > 900 ? 2 : 1;

	for (let y = 2; y < height - 2; y += rowStep) {
		const rowOffset = y * width;
		let x = 0;

		// 提取整行的交替游程
		const runs: number[] = [];
		const vals: number[] = [];
		while (x < width) {
			const v = binary[rowOffset + x];
			const start = x;
			while (x < width && binary[rowOffset + x] === v) x++;
			runs.push(x - start);
			vals.push(v);
		}

		// 滑动 5 段窗口：fg-bg-fg-bg-fg
		let posX = 0;
		for (let i = 0; i <= runs.length - 5; i++) {
			if (vals[i] === 1) {
				const r0 = runs[i];
				const r1 = runs[i + 1];
				const r2 = runs[i + 2];
				const r3 = runs[i + 3];
				const r4 = runs[i + 4];

				if (matchesBullseyeRuns(r0, r1, r2, r3, r4, maxDiameter)) {
					const diamH = r0 + r1 + r2 + r3 + r4;
					const cx = Math.round(posX + r0 + r1 + r2 / 2);
					const maxSteps = Math.ceil(diamH * 0.85);

					// 垂直 + 45° + 135° 四方向同心圆一致性校验
					const diamV = measureRayBullseye(binary, width, height, cx, y, 0, 1, maxSteps, maxDiameter);
					if (diamV > 0) {
						const hvRatio = diamV / diamH;
						if (hvRatio >= 0.75 && hvRatio <= 1.33) {
							const avgHV = (diamH + diamV) / 2;
							const diamD1 = measureRayBullseye(binary, width, height, cx, y, 1, 1, maxSteps, maxDiameter);
							const diamD2 = measureRayBullseye(binary, width, height, cx, y, 1, -1, maxSteps, maxDiameter);

							if (diamD1 > 0 && diamD2 > 0) {
								const d1Ratio = diamD1 / avgHV;
								const d2Ratio = diamD2 / avgHV;
								// 圆形牛眼对角线直径约等于水平/垂直直径（方形定位点约为 1.41 倍）
								if (d1Ratio >= 0.76 && d1Ratio <= 1.26 && d2Ratio >= 0.76 && d2Ratio <= 1.26) {
									const avgDiam = (diamH + diamV + diamD1 + diamD2) / 4;
									hits.push({ x: cx, y, diameter: avgDiam });
								}
							}
						}
					}
				}
			}
			posX += runs[i];
		}
	}

	// 聚类合并相邻命中点
	const clusters: BullseyeCluster[] = [];
	for (const hit of hits) {
		let merged = false;
		for (const cluster of clusters) {
			const dist = Math.hypot(hit.x - cluster.x, hit.y - cluster.y);
			const maxDist = Math.max(5, Math.max(hit.diameter, cluster.diameter) * 0.45);
			const diamRatio = Math.max(hit.diameter, cluster.diameter) / Math.min(hit.diameter, cluster.diameter);

			if (dist <= maxDist && diamRatio <= 1.35) {
				const nextCount = cluster.count + 1;
				cluster.x = (cluster.x * cluster.count + hit.x) / nextCount;
				cluster.y = (cluster.y * cluster.count + hit.y) / nextCount;
				cluster.diameter = (cluster.diameter * cluster.count + hit.diameter) / nextCount;
				cluster.count = nextCount;
				merged = true;
				break;
			}
		}
		if (!merged) {
			clusters.push({ x: hit.x, y: hit.y, diameter: hit.diameter, count: 1 });
		}
	}

	return clusters.sort((a, b) => b.count - a.count).slice(0, 48);
}

/**
 * 验证圆周环带是否具有葵花码特有的高频放射状交替纹理
 */
function hasRadialCodeRingTexture(
	binary: Uint8Array,
	width: number,
	height: number,
	cx: number,
	cy: number,
	distToFinder: number,
): boolean {
	const sampleRadii = [distToFinder * 0.62, distToFinder * 0.85];
	const sampleCount = 144;
	let validRings = 0;

	for (const r of sampleRadii) {
		let transitions = 0;
		let fgCount = 0;
		let validSamples = 0;
		let prev = -1;

		for (let i = 0; i < sampleCount; i++) {
			const angle = (i / sampleCount) * Math.PI * 2;
			const sx = Math.round(cx + Math.cos(angle) * r);
			const sy = Math.round(cy + Math.sin(angle) * r);
			if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;

			const v = binary[sy * width + sx];
			if (v === 1) fgCount++;
			if (prev !== -1 && v !== prev) transitions++;
			prev = v;
			validSamples++;
		}

		if (validSamples < sampleCount * 0.8) continue;
		const fgRatio = fgCount / validSamples;
		if (transitions >= 18 && fgRatio >= 0.12 && fgRatio <= 0.88) {
			validRings++;
		}
	}

	return validRings >= 1;
}

function findTripletsInPolarity(binary: Uint8Array, width: number, height: number): CodeBoundingBox[] {
	const clusters = findCircularBullseyes(binary, width, height);
	if (clusters.length < 3) return [];

	const boxes: CodeBoundingBox[] = [];

	for (let i = 0; i < clusters.length; i++) {
		for (let j = i + 1; j < clusters.length; j++) {
			for (let k = j + 1; k < clusters.length; k++) {
				const pts = [clusters[i], clusters[j], clusters[k]];
				const minD = Math.min(pts[0].diameter, pts[1].diameter, pts[2].diameter);
				const maxD = Math.max(pts[0].diameter, pts[1].diameter, pts[2].diameter);
				if (maxD / minD > 1.38) continue;

				const avgD = (pts[0].diameter + pts[1].diameter + pts[2].diameter) / 3;
				const d01 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
				const d12 = Math.hypot(pts[1].x - pts[2].x, pts[1].y - pts[2].y);
				const d20 = Math.hypot(pts[2].x - pts[0].x, pts[2].y - pts[0].y);

				// 找出斜边及直角顶点
				let vertex: BullseyeCluster;
				let p1: BullseyeCluster;
				let p2: BullseyeCluster;
				let leg1: number;
				let leg2: number;
				let hyp: number;

				if (d01 >= d12 && d01 >= d20) {
					vertex = pts[2];
					p1 = pts[0];
					p2 = pts[1];
					leg1 = d20;
					leg2 = d12;
					hyp = d01;
				} else if (d12 >= d01 && d12 >= d20) {
					vertex = pts[0];
					p1 = pts[1];
					p2 = pts[2];
					leg1 = d01;
					leg2 = d20;
					hyp = d12;
				} else {
					vertex = pts[1];
					p1 = pts[0];
					p2 = pts[2];
					leg1 = d01;
					leg2 = d12;
					hyp = d20;
				}

				if (leg1 < 10 || leg2 < 10) continue;

				// 等腰直角三角形约束
				const legRatio = Math.max(leg1, leg2) / Math.min(leg1, leg2);
				if (legRatio > 1.22) continue;

				const avgLeg = (leg1 + leg2) / 2;
				const hypRatio = hyp / avgLeg;
				if (hypRatio < 1.22 || hypRatio > 1.62) continue;

				const v1x = p1.x - vertex.x;
				const v1y = p1.y - vertex.y;
				const v2x = p2.x - vertex.x;
				const v2y = p2.y - vertex.y;
				const cosTheta = (v1x * v2x + v1y * v2y) / (leg1 * leg2);
				if (Math.abs(cosTheta) > 0.22) continue;

				// 牛眼直径与直角边长比例校验（微信葵花码约 2.4 ~ 7.0）
				const legToDiam = avgLeg / avgD;
				if (legToDiam < 2.2 || legToDiam > 7.5) continue;

				const cx = (p1.x + p2.x) / 2;
				const cy = (p1.y + p2.y) / 2;
				const distToFinder = hyp / 2;

				// 环带高频放射纹理校验，防止普通装饰圆点误判
				if (!hasRadialCodeRingTexture(binary, width, height, cx, cy, distToFinder)) {
					continue;
				}

				// 外接圆半径包含外圈 36 射线与右下角小程序 Logo，外扩 8% 安全边距
				const outerRadius = (distToFinder + avgD * 1.1) * 1.08;
				const left = Math.max(0, Math.floor(cx - outerRadius));
				const top = Math.max(0, Math.floor(cy - outerRadius));
				const right = Math.min(width, Math.ceil(cx + outerRadius));
				const bottom = Math.min(height, Math.ceil(cy + outerRadius));

				if (right > left && bottom > top) {
					boxes.push({
						left,
						top,
						width: right - left,
						height: bottom - top,
						source: "wxacode",
					});
				}
			}
		}
	}

	return boxes;
}

/**
 * 检测灰度图中的微信小程序葵花码（支持正向深色码与反色浅色码）
 */
export function detectWxaCodeBoxes(gray: Uint8Array, width: number, height: number): CodeBoundingBox[] {
	if (width < 40 || height < 40) return [];

	const integral = buildIntegralImage(gray, width, height);
	const normalBinary = adaptiveBinarize(gray, integral, width, height, false);
	const invertedBinary = adaptiveBinarize(gray, integral, width, height, true);

	return [
		...findTripletsInPolarity(normalBinary, width, height),
		...findTripletsInPolarity(invertedBinary, width, height),
	];
}
