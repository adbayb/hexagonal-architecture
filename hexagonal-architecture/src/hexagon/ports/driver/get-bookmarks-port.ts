/** Lists the currently bookmarked products. */
export type GetBookmarksPort = {
	getBookmarks: () => Promise<GetBookmarksOutput>;
};

type GetBookmarksOutput = readonly { id: string; title: string }[];
