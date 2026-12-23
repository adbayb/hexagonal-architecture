import { describe, expect, test } from "vitest";
import { Bookmark } from "../../hexagon";
import { MemoryBookmarkStoreAdapter } from "./memory-bookmark-store-adapter";

describe("in-memory bookmark store", () => {
	test("should retain one bookmark per product and remove it", async () => {
		const store = new MemoryBookmarkStoreAdapter();

		await store.create(new Bookmark({ id: "1", title: "Phone" }));
		await store.create(new Bookmark({ id: "1", title: "Phone" }));

		const bookmarks = await store.findAll();

		expect(
			bookmarks.map((bookmark) => {
				return bookmark.summarize();
			}),
		).toStrictEqual([{ id: "1", title: "Phone" }]);

		await store.remove("1");
		await expect(store.findAll()).resolves.toStrictEqual([]);
	});
});
