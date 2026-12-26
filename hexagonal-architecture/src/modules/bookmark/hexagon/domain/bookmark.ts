/** A bookmarked product identified by its product id. */
export class Bookmark {
	public readonly id: string;

	public readonly title: string;

	public constructor(properties: Pick<Bookmark, "id" | "title">) {
		if (!properties.id.trim() || !properties.title.trim()) {
			throw new Error("A bookmark requires an id and title");
		}

		this.id = properties.id;
		this.title = properties.title;
	}

	/** @returns Plain bookmark data for a driver. */
	public summarize() {
		return { id: this.id, title: this.title };
	}
}
