/** Signals that the catalog cannot currently provide products, whatever their source. */
export class ProductsUnavailableError extends Error {
	public override readonly name = "ProductsUnavailableError";

	public constructor(options?: ErrorOptions) {
		super("Products are unavailable", options);
	}
}
