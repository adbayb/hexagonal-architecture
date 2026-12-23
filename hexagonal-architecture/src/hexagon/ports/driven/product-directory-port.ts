import type { Product } from "../../domain/product";

/** Provides products to the application. */
export type ProductDirectoryPort = {
	findAll: () => Promise<readonly Product[]>;
};
