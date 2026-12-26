import {
	Button,
	Callout,
	Drawer,
	List,
	Stack,
	Typography,
	VisuallyHidden,
} from "@adbayb/design-system";
import { useState } from "react";
import { BookmarkButton } from "./bookmark-button";
import { useBookmarks } from "./bookmarks-provider";

export const BookmarksView = () => {
	const { bookmarks, error } = useBookmarks();
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<Button
				onPress={() => {
					setIsOpen(true);
				}}
				variant="secondary"
			>{`Bookmarks (${bookmarks.length})`}</Button>
			<VisuallyHidden>
				<output>{bookmarks.length} bookmarks.</output>
			</VisuallyHidden>
			{error && !isOpen && <Callout variant="danger">{error}</Callout>}
			<Drawer
				title="Bookmarks"
				isOpen={isOpen}
				onClose={() => {
					setIsOpen(false);
				}}
			>
				<Stack
					alignItems="stretch"
					gap={4}
				>
					{error && <Callout variant="danger">{error}</Callout>}
					{bookmarks.length === 0 ? (
						<Typography variant="caption">
							No bookmarks yet. Bookmark a product to find it back here.
						</Typography>
					) : (
						<List
							items={[...bookmarks]}
							renderItem={({ id, title }) => {
								return (
									<Stack
										alignItems="center"
										gap={6}
										justifyContent="space-between"
										orientation="horizontal"
										paddingVertical={3}
									>
										<Typography variant="body">{title}</Typography>
										<BookmarkButton
											id={id}
											title={title}
										/>
									</Stack>
								);
							}}
						/>
					)}
				</Stack>
			</Drawer>
		</>
	);
};
