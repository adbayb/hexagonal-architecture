import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { GetBookmarksPort, ToggleBookmarkPort } from "../../hexagon";

type Bookmark = Awaited<ReturnType<GetBookmarksPort["getBookmarks"]>>[number];

type BookmarksContextValue = {
	readonly bookmarks: readonly Bookmark[];
	readonly error: string;
	readonly isPending: boolean;
	readonly toggle: (bookmark: Bookmark) => Promise<void>;
};

type BookmarksProviderProps = {
	readonly children: ReactNode;
	readonly getBookmarks: GetBookmarksPort;
	readonly toggleBookmark: ToggleBookmarkPort;
};

const BookmarksContext = createContext<BookmarksContextValue | undefined>(undefined);

// Keeps every bookmark view on the page in sync.
export const BookmarksProvider = ({
	children,
	getBookmarks,
	toggleBookmark,
}: BookmarksProviderProps) => {
	const [bookmarks, setBookmarks] = useState<readonly Bookmark[]>([]);
	const [error, setError] = useState("");
	const [isPending, setIsPending] = useState(false);
	const pending = useRef(false);
	const revision = useRef(0);

	useEffect(() => {
		let active = true;
		const initialRevision = revision.current;

		const loadBookmarks = async () => {
			try {
				const result = await getBookmarks.getBookmarks();

				if (active && initialRevision === revision.current) {
					setBookmarks(result);
				}
			} catch {
				if (active && initialRevision === revision.current) {
					setError("Unable to load bookmarks");
				}
			}
		};

		void loadBookmarks();

		return () => {
			active = false;
		};
	}, [getBookmarks]);

	const toggle = useCallback(
		async (bookmark: Bookmark) => {
			if (pending.current) {
				return;
			}

			pending.current = true;
			revision.current += 1;
			setIsPending(true);

			try {
				await toggleBookmark.toggleBookmark(bookmark);
				setBookmarks(await getBookmarks.getBookmarks());
				setError("");
			} catch {
				setError("Unable to update bookmarks");
			}

			pending.current = false;
			setIsPending(false);
		},
		[getBookmarks, toggleBookmark],
	);

	const value = useMemo(() => {
		return { bookmarks, error, isPending, toggle };
	}, [bookmarks, error, isPending, toggle]);

	return <BookmarksContext value={value}>{children}</BookmarksContext>;
};

export const useBookmarks = () => {
	const value = use(BookmarksContext);

	if (!value) {
		throw new Error("Bookmark views must be rendered inside BookmarksProvider");
	}

	return value;
};
