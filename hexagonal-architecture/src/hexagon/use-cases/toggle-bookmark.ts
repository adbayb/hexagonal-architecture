import { Bookmark } from "../domain/bookmark";
import type { BookmarkStorePort } from "../ports/driven/bookmark-store-port";
import type { ToggleBookmarkPort } from "../ports/driver/toggle-bookmark-port";

/** Toggles one product's bookmark. */
export class ToggleBookmark implements ToggleBookmarkPort {
	private readonly bookmarkStore: BookmarkStorePort;

	public constructor(bookmarkStore: BookmarkStorePort) {
		this.bookmarkStore = bookmarkStore;
	}

	public async toggleBookmark(
		input: Parameters<ToggleBookmarkPort["toggleBookmark"]>[0],
	): Promise<void> {
		const bookmark = new Bookmark(input);
		const bookmarks = await this.bookmarkStore.findAll();

		if (
			bookmarks.some((current) => {
				return current.id === bookmark.id;
			})
		) {
			await this.bookmarkStore.remove(bookmark.id);

			return;
		}

		await this.bookmarkStore.create(bookmark);
	}
}
