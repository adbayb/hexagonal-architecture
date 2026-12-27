/** Signals that the catalog cannot currently provide products, whatever their source. */
export class ProductCatalogUnavailableError extends Error {
	public override readonly name = "ProductCatalogUnavailableError";

	public constructor(options?: ErrorOptions) {
		super("Products are unavailable", options);
	}
}
