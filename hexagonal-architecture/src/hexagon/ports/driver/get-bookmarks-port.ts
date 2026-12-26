export type GetBookmarksOutput = readonly { id: string; title: string }[];

/** Lists the currently bookmarked products. */
export type GetBookmarksPort = {
	getBookmarks: () => Promise<GetBookmarksOutput>;
};
