import { Product, ProductCatalogUnavailableError } from "../../hexagon";
import type { ProductDirectoryPort } from "../../hexagon";

const PRODUCTS_URL = "https://dummyjson.com/products/";
const REQUEST_TIMEOUT_MS = 10_000;

/** Maps DummyJSON products to the catalog's product directory port. */
export class DummyJsonProductDirectoryAdapter implements ProductDirectoryPort {
	private readonly get: typeof fetch;

	public constructor(get: typeof fetch) {
		this.get = get;
	}

	private static toProduct(input: unknown): Product {
		if (
			typeof input !== "object" ||
			input === null ||
			!("id" in input) ||
			!("title" in input) ||
			!("price" in input) ||
			!("thumbnail" in input) ||
			typeof input.id !== "number" ||
			typeof input.title !== "string" ||
			typeof input.price !== "number" ||
			typeof input.thumbnail !== "string" ||
			("brand" in input && input.brand !== undefined && typeof input.brand !== "string")
		) {
			throw new Error("The product service returned an invalid product");
		}

		return new Product({
			id: String(input.id),
			title: input.title,
			brand: "brand" in input && typeof input.brand === "string" ? input.brand : undefined,
			price: input.price,
			thumbnail: input.thumbnail,
		});
	}

	public async findAll(): Promise<readonly Product[]> {
		try {
			return await this.requestProducts();
		} catch (error: unknown) {
			throw new ProductCatalogUnavailableError({ cause: error });
		}
	}

	private async requestProducts(): Promise<readonly Product[]> {
		const response = await this.get(PRODUCTS_URL, {
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});

		if (!response.ok) {
			throw new Error(`The product service returned HTTP ${response.status}`);
		}

		const body: unknown = await response.json();

		if (
			typeof body !== "object" ||
			body === null ||
			!("products" in body) ||
			!Array.isArray(body.products)
		) {
			throw new Error("The product service returned an invalid catalog");
		}

		return body.products.map((item: unknown) => {
			return DummyJsonProductDirectoryAdapter.toProduct(item);
		});
	}
}
