import { describe, expect, test } from "vitest";
import type { Bookmark } from "../domain/bookmark";
import type { BookmarkStorePort } from "../ports/driven/bookmark-store-port";
import { expectBookmarkStoreContract } from "../ports/driven/bookmark-store-port.contract";
import { GetBookmarks } from "./get-bookmarks";
import { ToggleBookmark } from "./toggle-bookmark";

class BookmarkStoreDouble implements BookmarkStorePort {
	private bookmarks: Bookmark[] = [];

	public async create(bookmark: Bookmark) {
		await this.remove(bookmark.id);
		this.bookmarks.push(bookmark);
	}

	public async findAll() {
		return [...this.bookmarks];
	}

	public async remove(id: string) {
		this.bookmarks = this.bookmarks.filter((bookmark) => {
			return bookmark.id !== id;
		});
	}
}

describe("bookmarks with a test double", () => {
	test("should use a double that satisfies the bookmark store contract", async () => {
		await expect(
			expectBookmarkStoreContract(new BookmarkStoreDouble()),
		).resolves.toBeUndefined();
	});

	test("should add and remove a bookmark visible through the other driver port", async () => {
		const store = new BookmarkStoreDouble();
		const toggle = new ToggleBookmark(store);
		const list = new GetBookmarks(store);

		await toggle.toggleBookmark({ id: "1", title: "Keyboard" });
		await expect(list.getBookmarks()).resolves.toStrictEqual([{ id: "1", title: "Keyboard" }]);
		await toggle.toggleBookmark({ id: "1", title: "Keyboard" });
		await expect(list.getBookmarks()).resolves.toStrictEqual([]);
	});

	test("should reject invalid bookmarks without changing the store", async () => {
		const store = new BookmarkStoreDouble();

		await expect(
			new ToggleBookmark(store).toggleBookmark({ id: "", title: "Missing id" }),
		).rejects.toThrow("requires");

		await expect(new GetBookmarks(store).getBookmarks()).resolves.toStrictEqual([]);
	});
});
