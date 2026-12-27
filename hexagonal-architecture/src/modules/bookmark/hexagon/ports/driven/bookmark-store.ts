import type { Bookmark } from "../../domain/bookmark";

/** Stores at most one bookmark per product. */
export type BookmarkStorePort = {
	/** Adds a bookmark, replacing any bookmark with the same id. */
	create: (bookmark: Bookmark) => Promise<void>;
	/** Lists bookmarks from the least to the most recently created. */
	findAll: () => Promise<readonly Bookmark[]>;
	/** Removes a bookmark; an unknown id has no effect. */
	remove: (id: string) => Promise<void>;
};
