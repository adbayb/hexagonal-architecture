import type { Product } from "../../domain/product";

/** Provides products to the application. */
export type ProductDirectoryPort = {
	/** Rejects with `ProductCatalogUnavailableError` when products cannot be provided. */
	findAll: () => Promise<readonly Product[]>;
};
