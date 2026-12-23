/** Lists the currently bookmarked products. */
export type GetBookmarksPort = {
	getBookmarks: () => Promise<readonly { id: string; title: string }[]>;
};
