export type GetProductsInput = {
	query: string;
	sort: "ascending" | "default" | "descending";
};

export type GetProductsOutput = readonly {
	id: string;
	title: string;
	brand: string | undefined;
	/** Price in US dollars. */
	price: number;
	thumbnail: string;
}[];

/** Searches products and optionally sorts them by price. */
export type GetProductsPort = {
	/** Rejects with `ProductsUnavailableError` when the catalog cannot be read. */
	getProducts: (input: GetProductsInput) => Promise<GetProductsOutput>;
};
