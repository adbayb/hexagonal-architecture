import type { Bookmark } from "../../domain/bookmark";

/** Stores bookmarks for the current application session. */
export type BookmarkStorePort = {
	create: (bookmark: Bookmark) => Promise<void>;
	findAll: () => Promise<readonly Bookmark[]>;
	remove: (id: string) => Promise<void>;
};
