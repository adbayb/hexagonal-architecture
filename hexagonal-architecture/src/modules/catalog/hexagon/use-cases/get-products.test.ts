import { describe, expect, test } from "vitest";
import { Product } from "../domain/product";
import { ProductCatalogUnavailableError } from "../domain/product-catalog-unavailable-error";
import type { ProductDirectoryPort } from "../ports/driven/product-directory-port";
import type { GetProductsPort } from "../ports/driver/get-products-port";
import { GetProducts } from "./get-products";

const products = [
	new Product({ id: "1", title: "Keyboard", brand: "Acme", price: 79, thumbnail: "keyboard" }),
	new Product({ id: "2", title: "Mouse", brand: "ACME", price: 29, thumbnail: "mouse" }),
	new Product({ id: "3", title: "Lamp", brand: undefined, price: 45, thumbnail: "lamp" }),
];

describe("get products with a test double", () => {
	const directory: ProductDirectoryPort = {
		async findAll() {
			return products;
		},
	};

	const catalog: GetProductsPort = new GetProducts(directory);

	test("should search title and brand without case or surrounding whitespace", async () => {
		const byBrand = await catalog.getProducts({ query: " acMe ", sort: "ascending" });
		const byTitle = await catalog.getProducts({ query: "lamp", sort: "default" });

		expect(
			byBrand.map((product) => {
				return product.id;
			}),
		).toStrictEqual(["2", "1"]);

		expect(
			byTitle.map((product) => {
				return product.id;
			}),
		).toStrictEqual(["3"]);
	});

	test("should retain source order by default and sort prices in either direction", async () => {
		for (const [sort, expected] of [
			["default", ["1", "2", "3"]],
			["ascending", ["2", "3", "1"]],
			["descending", ["1", "3", "2"]],
		] as const) {
			const matches = await catalog.getProducts({ query: "", sort });

			expect(
				matches.map((product) => {
					return product.id;
				}),
			).toStrictEqual(expected);
		}
	});

	test("should return no products when nothing matches", async () => {
		await expect(
			catalog.getProducts({ query: "missing", sort: "default" }),
		).resolves.toStrictEqual([]);
	});

	test("should propagate an unavailable catalog", async () => {
		const failure = new ProductCatalogUnavailableError();

		const unavailable: GetProductsPort = new GetProducts({
			async findAll() {
				throw failure;
			},
		});

		await expect(unavailable.getProducts({ query: "", sort: "default" })).rejects.toBe(failure);
	});
});
