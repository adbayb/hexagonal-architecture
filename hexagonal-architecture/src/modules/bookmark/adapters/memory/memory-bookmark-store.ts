import type { Bookmark, BookmarkStorePort } from "../../hexagon";

/** Keeps bookmarks in memory for the lifetime of the running page. */
export class MemoryBookmarkStoreAdapter implements BookmarkStorePort {
	private bookmarks: readonly Bookmark[] = [];

	public async create(bookmark: Bookmark): Promise<void> {
		this.bookmarks = [
			...this.bookmarks.filter((current) => {
				return current.id !== bookmark.id;
			}),
			bookmark,
		];
	}

	public async findAll(): Promise<readonly Bookmark[]> {
		return [...this.bookmarks];
	}

	public async remove(id: string): Promise<void> {
		this.bookmarks = this.bookmarks.filter((bookmark) => {
			return bookmark.id !== id;
		});
	}
}
