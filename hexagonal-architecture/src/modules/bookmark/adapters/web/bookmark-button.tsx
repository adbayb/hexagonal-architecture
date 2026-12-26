import { Button } from "@adbayb/design-system";
import { useBookmarks } from "./bookmarks-provider";

type BookmarkButtonProps = {
	readonly id: string;
	readonly title: string;
};

export const BookmarkButton = ({ id, title }: BookmarkButtonProps) => {
	const { bookmarks, isPending, toggle } = useBookmarks();

	const isBookmarked = bookmarks.some((bookmark) => {
		return bookmark.id === id;
	});

	return (
		<Button
			isDisabled={isPending}
			onPress={() => {
				void toggle({ id, title });
			}}
			variant="primary"
		>
			{isBookmarked ? "Remove" : "Bookmark"}
		</Button>
	);
};
