// @vitest-environment jsdom
import { DesignSystemProvider } from "@adbayb/design-system";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { GetProducts, Product, ProductCatalogUnavailableError } from "../../hexagon";
import type { GetProductsPort } from "../../hexagon";
import { GetProductsView } from "./get-products-view";

const Wrapper = ({ children }: { children: ReactNode }) => {
	return <DesignSystemProvider language="en">{children}</DesignSystemProvider>;
};

const renderAction = ({ id, title }: { id: string; title: string }) => {
	return <span>{`Action for ${title} (${id})`}</span>;
};

describe("catalog web driver", () => {
	afterEach(cleanup);

	test("should search products and give each one an action", async () => {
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
			<GetProductsView
				actionSlot={renderAction}
				getProducts={getProducts}
			/>,
			{ wrapper: Wrapper },
		);

		await expect(screen.findByText("KEYBOARD")).resolves.toBeInstanceOf(HTMLElement);
		fireEvent.change(screen.getByLabelText("Search products"), { target: { value: "acme" } });

		await waitFor(() => {
			expect(screen.queryByText("LAMP")).toBeNull();
		});

		expect(screen.getByText("Action for Keyboard (1)")).toBeInstanceOf(HTMLElement);
	});

	test.each([
		[
			new ProductCatalogUnavailableError({ cause: new Error("HTTP 503") }),
			"The catalog is currently unavailable. Try again later.",
		],
		[new Error("internal detail"), "Unable to load products"],
	])("should describe a failure in its own words: %s", async (failure, message) => {
		const getProducts = new GetProducts({
			async findAll() {
				throw failure;
			},
		});

		render(
			<GetProductsView
				actionSlot={renderAction}
				getProducts={getProducts}
			/>,
			{ wrapper: Wrapper },
		);

		await expect(screen.findByText(message)).resolves.toBeInstanceOf(HTMLElement);
		expect(screen.queryByText("No products found")).toBeNull();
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

		render(
			<GetProductsView
				actionSlot={renderAction}
				getProducts={{ getProducts }}
			/>,
			{ wrapper: Wrapper },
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

		render(
			<GetProductsView
				actionSlot={renderAction}
				getProducts={{ getProducts }}
			/>,
			{ wrapper: Wrapper },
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
