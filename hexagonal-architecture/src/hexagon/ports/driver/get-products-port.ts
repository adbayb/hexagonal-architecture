/** Searches products and optionally sorts them by price. */
export type GetProductsPort = {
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
	price: number;
	thumbnail: string;
}[];
