/** A product offered by the catalog, with its price in US dollars. */
export class Product {
	public readonly brand: string | undefined;

	public readonly id: string;

	public readonly price: number;

	public readonly thumbnail: string;

	public readonly title: string;

	public constructor(
		properties: Pick<Product, "brand" | "id" | "price" | "thumbnail" | "title">,
	) {
		if (
			!properties.id.trim() ||
			!properties.title.trim() ||
			!Number.isFinite(properties.price) ||
			properties.price < 0
		) {
			throw new Error("A product requires an id, title, and non-negative price");
		}

		this.id = properties.id;
		this.title = properties.title;
		this.brand = properties.brand;
		this.price = properties.price;
		this.thumbnail = properties.thumbnail;
	}

	/**
	 * @param query - A search query; case and surrounding whitespace are ignored.
	 * @returns Whether the title or brand contains the query.
	 */
	public matches(query: string) {
		const term = query.trim().toLowerCase();

		return (
			this.title.toLowerCase().includes(term) ||
			this.brand?.toLowerCase().includes(term) === true
		);
	}

	/** @returns Plain product data for a driver. */
	public summarize() {
		return {
			id: this.id,
			title: this.title,
			brand: this.brand,
			price: this.price,
			thumbnail: this.thumbnail,
		};
	}
}
