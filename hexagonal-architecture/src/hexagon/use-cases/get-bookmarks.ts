import type { BookmarkStorePort } from "../ports/driven/bookmark-store-port";
import type { GetBookmarksPort } from "../ports/driver/get-bookmarks-port";

/** Lists bookmarks independently of their storage technology. */
export class GetBookmarks implements GetBookmarksPort {
	private readonly bookmarkStore: BookmarkStorePort;

	public constructor(bookmarkStore: BookmarkStorePort) {
		this.bookmarkStore = bookmarkStore;
	}

	public async getBookmarks(): ReturnType<GetBookmarksPort["getBookmarks"]> {
		const bookmarks = await this.bookmarkStore.findAll();

		return bookmarks.map((bookmark) => {
			return bookmark.summarize();
		});
	}
}
