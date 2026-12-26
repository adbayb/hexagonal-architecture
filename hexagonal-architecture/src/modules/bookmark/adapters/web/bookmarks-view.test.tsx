// @vitest-environment jsdom
import { DesignSystemProvider } from "@adbayb/design-system";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test } from "vitest";
import { GetBookmarks, ToggleBookmark } from "../../hexagon";
import type { GetBookmarksPort, ToggleBookmarkPort } from "../../hexagon";
import { MemoryBookmarkStoreAdapter } from "../memory/memory-bookmark-store-adapter";
import { BookmarkButton } from "./bookmark-button";
import { BookmarksProvider } from "./bookmarks-provider";
import { BookmarksView } from "./bookmarks-view";

const Wrapper = ({ children }: { children: ReactNode }) => {
	return <DesignSystemProvider language="en">{children}</DesignSystemProvider>;
};

const renderBookmarks = (ports: {
	getBookmarks: GetBookmarksPort;
	toggleBookmark: ToggleBookmarkPort;
}) => {
	render(
		<BookmarksProvider {...ports}>
			<BookmarksView />
			<BookmarkButton
				id="1"
				title="Keyboard"
			/>
		</BookmarksProvider>,
		{ wrapper: Wrapper },
	);
};

describe("bookmark web driver", () => {
	afterEach(cleanup);

	test("should keep the button, counter, and drawer in sync", async () => {
		const store = new MemoryBookmarkStoreAdapter();

		renderBookmarks({
			getBookmarks: new GetBookmarks(store),
			toggleBookmark: new ToggleBookmark(store),
		});

		fireEvent.click(screen.getByRole("button", { name: "Bookmark" }));
		fireEvent.click(await screen.findByRole("button", { name: "Bookmarks (1)" }));

		const dialog = await screen.findByRole("dialog");

		expect(within(dialog).getByText("Keyboard")).toBeInstanceOf(HTMLElement);
		fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
		await screen.findByRole("button", { name: "Bookmarks (0)" });
		expect(screen.getByRole("button", { name: "Bookmark" })).toBeInstanceOf(HTMLElement);
	});

	test("should describe a failure to load bookmarks in its own words", async () => {
		renderBookmarks({
			getBookmarks: {
				async getBookmarks() {
					throw new Error("internal detail");
				},
			},
			toggleBookmark: new ToggleBookmark(new MemoryBookmarkStoreAdapter()),
		});

		await expect(screen.findByText("Unable to load bookmarks")).resolves.toBeInstanceOf(
			HTMLElement,
		);

		expect(screen.queryByText("internal detail")).toBeNull();
	});

	test("should describe a failure to update bookmarks and allow another attempt", async () => {
		renderBookmarks({
			getBookmarks: new GetBookmarks(new MemoryBookmarkStoreAdapter()),
			toggleBookmark: {
				async toggleBookmark() {
					throw new Error("internal detail");
				},
			},
		});

		fireEvent.click(screen.getByRole("button", { name: "Bookmark" }));

		await expect(screen.findByText("Unable to update bookmarks")).resolves.toBeInstanceOf(
			HTMLElement,
		);

		expect(screen.queryByText("internal detail")).toBeNull();

		expect(screen.getByRole<HTMLButtonElement>("button", { name: "Bookmark" }).disabled).toBe(
			false,
		);
	});
});
