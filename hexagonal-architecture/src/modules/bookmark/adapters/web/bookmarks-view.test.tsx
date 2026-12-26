// @vitest-environment jsdom
import { DesignSystemProvider } from "@adbayb/design-system";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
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

	test("should not let a late initial load overwrite a newer bookmark", async () => {
		const initial =
			Promise.withResolvers<Awaited<ReturnType<GetBookmarksPort["getBookmarks"]>>>();

		renderBookmarks({
			getBookmarks: {
				getBookmarks: vi
					.fn<GetBookmarksPort["getBookmarks"]>()
					.mockReturnValueOnce(initial.promise)
					.mockResolvedValueOnce([{ id: "1", title: "Keyboard" }]),
			},
			toggleBookmark: {
				async toggleBookmark() {
					/* Empty */
				},
			},
		});

		fireEvent.click(screen.getByRole("button", { name: "Bookmark" }));
		await screen.findByRole("button", { name: "Bookmarks (1)" });

		await act(async () => {
			initial.resolve([]);
		});

		expect(screen.getByRole("button", { name: "Bookmarks (1)" })).toBeInstanceOf(HTMLElement);
	});

	test("should ignore another toggle while one is pending", async () => {
		const pending = Promise.withResolvers<undefined>();
		let toggleCount = 0;

		renderBookmarks({
			getBookmarks: new GetBookmarks(new MemoryBookmarkStoreAdapter()),
			toggleBookmark: {
				async toggleBookmark() {
					toggleCount += 1;
					await pending.promise;
				},
			},
		});

		const button = screen.getByRole("button", { name: "Bookmark" });

		// Both clicks happen before React can disable the button.
		await act(async () => {
			button.click();
			button.click();
		});

		expect(toggleCount).toBe(1);

		await act(async () => {
			pending.resolve(undefined);
		});
	});

	test("should show an update error in the drawer and clear it after a success", async () => {
		const toggleBookmark = vi
			.fn<ToggleBookmarkPort["toggleBookmark"]>()
			.mockRejectedValueOnce(new Error("internal detail"))
			.mockResolvedValueOnce();

		renderBookmarks({
			getBookmarks: {
				async getBookmarks() {
					return [{ id: "1", title: "Keyboard" }];
				},
			},
			toggleBookmark: { toggleBookmark },
		});

		fireEvent.click(await screen.findByRole("button", { name: "Bookmarks (1)" }));

		const dialog = await screen.findByRole("dialog");

		fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

		await expect(
			within(dialog).findByText("Unable to update bookmarks"),
		).resolves.toBeInstanceOf(HTMLElement);

		fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

		await waitFor(() => {
			expect(screen.queryByText("Unable to update bookmarks")).toBeNull();
		});
	});
});
