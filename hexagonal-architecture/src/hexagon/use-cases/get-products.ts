import type { ProductDirectoryPort } from "../ports/driven/product-directory-port";
import type {
	GetProductsInput,
	GetProductsOutput,
	GetProductsPort,
} from "../ports/driver/get-products-port";

/** Filters and sorts the catalog without knowing its source. */
export class GetProducts implements GetProductsPort {
	private readonly productDirectory: ProductDirectoryPort;

	public constructor(productDirectory: ProductDirectoryPort) {
		this.productDirectory = productDirectory;
	}

	public async getProducts(input: GetProductsInput): Promise<GetProductsOutput> {
		const products = await this.productDirectory.findAll();

		const matching = products.filter((product) => {
			return product.matches(input.query);
		});

		const ordered =
			input.sort === "default"
				? matching
				: matching.toSorted((left, right) => {
						return input.sort === "ascending"
							? left.price - right.price
							: right.price - left.price;
					});

		return ordered.map((product) => {
			return product.summarize();
		});
	}
}
