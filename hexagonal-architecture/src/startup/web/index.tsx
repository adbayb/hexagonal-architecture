import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DummyJsonProductDirectoryAdapter } from "../../adapters/dummy-json/dummy-json-product-directory-adapter";
import { MemoryBookmarkStoreAdapter } from "../../adapters/memory/memory-bookmark-store-adapter";
import { GetBookmarks, GetProducts, ToggleBookmark } from "../../hexagon";
import { CatalogView } from "./views/catalog-view";

const dummyJsonProductDirectoryAdapter = new DummyJsonProductDirectoryAdapter(
	globalThis.fetch.bind(globalThis),
);

const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();
const getProducts = new GetProducts(dummyJsonProductDirectoryAdapter);
const getBookmarks = new GetBookmarks(memoryBookmarkStoreAdapter);
const toggleBookmark = new ToggleBookmark(memoryBookmarkStoreAdapter);
const root = document.querySelector("#root");

if (root) {
	createRoot(root).render(
		<StrictMode>
			<CatalogView
				getBookmarks={getBookmarks}
				getProducts={getProducts}
				toggleBookmark={toggleBookmark}
			/>
		</StrictMode>,
	);
}
