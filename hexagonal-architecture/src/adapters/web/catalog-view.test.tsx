// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
	GetBookmarks,
	GetProducts,
	Product,
	ProductsUnavailableError,
	ToggleBookmark,
} from "../../hexagon";
import type { GetProductsPort } from "../../hexagon";
import { MemoryBookmarkStoreAdapter } from "../memory/memory-bookmark-store-adapter";
import { CatalogView } from "./catalog-view";

describe("catalog web driver", () => {
	afterEach(cleanup);

	test("should search products and keep bookmarks in sync with the drawer", async () => {
		const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();

		const getProducts = new GetProducts({
			async findAll() {
				return [
					new Product({
						id: "1",
						title: "Keyboard",
						brand: "Acme",
						price: 79,
						thumbnail: "keyboard",
					}),
					new Product({
						id: "2",
						title: "Lamp",
						brand: "Luma",
						price: 29,
						thumbnail: "lamp",
					}),
				];
			},
		});

		render(
			<CatalogView
				getBookmarks={new GetBookmarks(memoryBookmarkStoreAdapter)}
				getProducts={getProducts}
				toggleBookmark={new ToggleBookmark(memoryBookmarkStoreAdapter)}
			/>,
		);

		await expect(screen.findByText("KEYBOARD")).resolves.toBeInstanceOf(HTMLElement);
		fireEvent.change(screen.getByLabelText("Search products"), { target: { value: "acme" } });

		await waitFor(() => {
			expect(screen.queryByText("LAMP")).toBeNull();
		});

		fireEvent.click(screen.getByRole("button", { name: "Bookmark" }));
		await screen.findByRole("button", { name: "Bookmarks (1)" });
		fireEvent.click(screen.getByRole("button", { name: "Bookmarks (1)" }));

		const dialog = await screen.findByRole("dialog");

		expect(within(dialog).getByText("Keyboard")).toBeInstanceOf(HTMLElement);
		fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
		await screen.findByRole("button", { name: "Bookmarks (0)" });
		expect(screen.getByRole("button", { name: "Bookmark" })).toBeInstanceOf(HTMLElement);
	});

	test.each([
		[
			new ProductsUnavailableError({ cause: new Error("HTTP 503") }),
			"The catalog is currently unavailable. Try again later.",
		],
		[new Error("internal detail"), "Unable to load products"],
	])("should describe a failure in its own words: %s", async (failure, message) => {
		const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();

		const getProducts = new GetProducts({
			async findAll() {
				throw failure;
			},
		});

		render(
			<CatalogView
				getBookmarks={new GetBookmarks(memoryBookmarkStoreAdapter)}
				getProducts={getProducts}
				toggleBookmark={new ToggleBookmark(memoryBookmarkStoreAdapter)}
			/>,
		);

		await expect(screen.findByText(message)).resolves.toBeInstanceOf(HTMLElement);
		expect(screen.queryByText("No products found")).toBeNull();
	});

	test("should describe a failure to load bookmarks in its own words", async () => {
		const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();

		render(
			<CatalogView
				getBookmarks={{
					async getBookmarks() {
						throw new Error("internal detail");
					},
				}}
				getProducts={{
					async getProducts() {
						return [];
					},
				}}
				toggleBookmark={new ToggleBookmark(memoryBookmarkStoreAdapter)}
			/>,
		);

		await expect(screen.findByText("Unable to load bookmarks")).resolves.toBeInstanceOf(
			HTMLElement,
		);

		expect(screen.queryByText("internal detail")).toBeNull();
	});

	test("should describe a failure to update bookmarks and allow another attempt", async () => {
		render(
			<CatalogView
				getBookmarks={new GetBookmarks(new MemoryBookmarkStoreAdapter())}
				getProducts={{
					async getProducts() {
						return [
							{
								id: "1",
								title: "Keyboard",
								brand: undefined,
								price: 79,
								thumbnail: "keyboard",
							},
						];
					},
				}}
				toggleBookmark={{
					async toggleBookmark() {
						throw new Error("internal detail");
					},
				}}
			/>,
		);

		fireEvent.click(await screen.findByRole("button", { name: "Bookmark" }));

		await expect(screen.findByText("Unable to update bookmarks")).resolves.toBeInstanceOf(
			HTMLElement,
		);

		expect(screen.queryByText("internal detail")).toBeNull();

		expect(screen.getByRole<HTMLButtonElement>("button", { name: "Bookmark" }).disabled).toBe(
			false,
		);
	});

	test("should not show previous products while a new search is pending", async () => {
		const pending =
			Promise.withResolvers<Awaited<ReturnType<GetProductsPort["getProducts"]>>>();

		const getProducts = vi
			.fn<GetProductsPort["getProducts"]>()
			.mockResolvedValueOnce([
				{ id: "1", title: "Keyboard", brand: undefined, price: 79, thumbnail: "keyboard" },
			])
			.mockReturnValueOnce(pending.promise);

		const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();

		render(
			<CatalogView
				getBookmarks={new GetBookmarks(memoryBookmarkStoreAdapter)}
				getProducts={{ getProducts }}
				toggleBookmark={new ToggleBookmark(memoryBookmarkStoreAdapter)}
			/>,
		);

		await screen.findByText("KEYBOARD");
		fireEvent.change(screen.getByLabelText("Search products"), { target: { value: "lamp" } });
		expect(screen.queryByText("KEYBOARD")).toBeNull();

		await act(async () => {
			pending.resolve([]);
		});
	});

	test("should not let an older search overwrite a newer result", async () => {
		const first = Promise.withResolvers<Awaited<ReturnType<GetProductsPort["getProducts"]>>>();
		const second = Promise.withResolvers<Awaited<ReturnType<GetProductsPort["getProducts"]>>>();

		const getProducts = vi
			.fn<GetProductsPort["getProducts"]>()
			.mockReturnValueOnce(first.promise)
			.mockReturnValueOnce(second.promise);

		const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();

		render(
			<CatalogView
				getBookmarks={new GetBookmarks(memoryBookmarkStoreAdapter)}
				getProducts={{ getProducts }}
				toggleBookmark={new ToggleBookmark(memoryBookmarkStoreAdapter)}
			/>,
		);

		fireEvent.change(screen.getByLabelText("Search products"), { target: { value: "lamp" } });

		await act(async () => {
			second.resolve([
				{ id: "2", title: "Lamp", brand: undefined, price: 29, thumbnail: "lamp" },
			]);
		});

		await expect(screen.findByText("LAMP")).resolves.toBeInstanceOf(HTMLElement);

		await act(async () => {
			first.resolve([
				{ id: "1", title: "Keyboard", brand: "Acme", price: 79, thumbnail: "keyboard" },
			]);
		});

		expect(screen.queryByText("KEYBOARD")).toBeNull();
	});
});
