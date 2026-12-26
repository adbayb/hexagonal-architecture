export type ToggleBookmarkInput = { id: string; title: string };

/** Adds an absent bookmark or removes an existing one. */
export type ToggleBookmarkPort = {
	toggleBookmark: (input: ToggleBookmarkInput) => Promise<void>;
};
