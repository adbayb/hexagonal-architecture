/** Searches products and optionally sorts them by price. */
export type GetProductsPort = {
	/** Rejects with `ProductCatalogUnavailableError` when the catalog cannot be read. */
	getProducts: (input: GetProductsInput) => Promise<GetProductsOutput>;
};

type GetProductsInput = {
	query: string;
	sort: "ascending" | "default" | "descending";
};

type GetProductsOutput = readonly {
	id: string;
	title: string;
	brand: string | undefined;
	/** Price in US dollars. */
	price: number;
	thumbnail: string;
}[];
