const PENDING_RELOAD_TAB_KEY = "pendingReloadTabId";

export default defineBackground(() => {
	let reloadHandled = false;

	const flushPendingTabReload = async () => {
		if (reloadHandled) return;
		const stored = await browser.storage.local.get(PENDING_RELOAD_TAB_KEY);
		const tabId = stored[PENDING_RELOAD_TAB_KEY];
		if (typeof tabId !== "number") return;

		reloadHandled = true;
		await browser.storage.local.remove(PENDING_RELOAD_TAB_KEY);
		try {
			await browser.tabs.reload(tabId);
		} catch {
			// 标签页可能已关闭，忽略即可
		}
	};

	void flushPendingTabReload();
	browser.runtime.onInstalled.addListener(() => {
		void flushPendingTabReload();
	});

	browser.runtime.onMessage.addListener(async (message, sender) => {
		if (message.type === "copy_taobao_pic") {
			await browser.notifications.create({
				title: "复制成功",
				message: "已复制到剪贴板",
				iconUrl: browser.runtime.getURL("/icon/128.png"),
				type: "basic",
			});
		} else if (message.type === "reload_extension") {
			if (sender.tab?.id !== undefined) {
				await browser.storage.local.set({
					[PENDING_RELOAD_TAB_KEY]: sender.tab.id,
				});
			}
			setTimeout(() => {
				browser.runtime.reload();
			}, 50);
		}
	});
});
