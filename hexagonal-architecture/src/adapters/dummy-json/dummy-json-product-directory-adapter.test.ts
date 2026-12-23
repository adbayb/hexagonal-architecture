import { describe, expect, test, vi } from "vitest";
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

	test("should reject service errors and malformed data", async () => {
		const get = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(new Response("", { status: 503 }))
			.mockResolvedValueOnce(Response.json({ products: [{ id: 1 }] }))
			.mockResolvedValueOnce(Response.json({ products: "invalid" }));

		const adapter = new DummyJsonProductDirectoryAdapter(get);

		await expect(adapter.findAll()).rejects.toThrow("HTTP 503");
		await expect(adapter.findAll()).rejects.toThrow("invalid product");
		await expect(adapter.findAll()).rejects.toThrow("invalid catalog");
	});
});
