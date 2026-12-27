import { assert, describe, expect, test, vi } from "vitest";
import { ProductCatalogUnavailableError } from "../../hexagon";
import { DummyJsonProductDirectoryAdapter } from "./dummy-json-product-directory-adapter";

describe("dummyJSON product directory", () => {
	test("should map the external product response to domain entities", async () => {
		const get = vi.fn<typeof fetch>().mockResolvedValue(
			Response.json({
				products: [
					{ id: 1, title: "Phone", brand: "Acme", price: 99, thumbnail: "image" },
					{ id: 2, title: "Lamp", price: 20, thumbnail: "image" },
				],
			}),
		);

		const products = await new DummyJsonProductDirectoryAdapter(get).findAll();

		expect(
			products.map((product) => {
				return product.summarize();
			}),
		).toStrictEqual([
			{ id: "1", title: "Phone", brand: "Acme", price: 99, thumbnail: "image" },
			{ id: "2", title: "Lamp", brand: undefined, price: 20, thumbnail: "image" },
		]);
	});

	test.each([
		[
			"a network failure",
			async () => {
				throw new TypeError("offline");
			},
			"offline",
		],
		[
			"an HTTP error",
			async () => {
				return new Response("", { status: 503 });
			},
			"HTTP 503",
		],
		[
			"malformed JSON",
			async () => {
				return new Response("{");
			},
			"JSON",
		],
		[
			"an invalid product",
			async () => {
				return Response.json({ products: [{ id: 1 }] });
			},
			"invalid product",
		],
		[
			"an invalid catalog",
			async () => {
				return Response.json({ products: "invalid" });
			},
			"invalid catalog",
		],
	])("should report %s as unavailable products and keep its cause", async (_, get, reason) => {
		const failure: unknown = await new DummyJsonProductDirectoryAdapter(get)
			.findAll()
			.catch((error: unknown) => {
				return error;
			});

		assert(failure instanceof ProductCatalogUnavailableError);
		expect(failure.message).toBe("Products are unavailable");
		expect(String(failure.cause)).toContain(reason);
	});
});
