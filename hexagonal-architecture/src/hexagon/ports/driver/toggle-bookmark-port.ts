/** Adds an absent bookmark or removes an existing one. */
export type ToggleBookmarkPort = {
	toggleBookmark: (input: { id: string; title: string }) => Promise<void>;
};
