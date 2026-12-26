import { expect } from "vitest";
import { Bookmark } from "../../domain/bookmark";
import type { BookmarkStorePort } from "./bookmark-store-port";

const summarizeAll = async (store: BookmarkStorePort) => {
	const bookmarks = await store.findAll();

	return bookmarks.map((bookmark) => {
		return bookmark.summarize();
	});
};

/**
 * Verifies the behavior every bookmark store must share, whether real or a test double.
 *
 * @param store - An empty store.
 */
export const expectBookmarkStoreContract = async (store: BookmarkStorePort) => {
	await store.create(new Bookmark({ id: "1", title: "Phone" }));
	await store.create(new Bookmark({ id: "1", title: "Smartphone" }));
	await store.create(new Bookmark({ id: "2", title: "Lamp" }));

	await expect(summarizeAll(store)).resolves.toStrictEqual([
		{ id: "1", title: "Smartphone" },
		{ id: "2", title: "Lamp" },
	]);

	await store.remove("1");
	await store.remove("unknown");
	await expect(summarizeAll(store)).resolves.toStrictEqual([{ id: "2", title: "Lamp" }]);
};
