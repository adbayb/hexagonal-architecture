import { DesignSystemProvider, Page, PageHeader, Stack } from "@adbayb/design-system";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
	BookmarkButton,
	BookmarksProvider,
	BookmarksView,
	GetBookmarks,
	MemoryBookmarkStoreAdapter,
	ToggleBookmark,
} from "../../modules/bookmark";
import {
	DummyJsonProductDirectoryAdapter,
	GetProducts,
	GetProductsView,
} from "../../modules/catalog";

const dummyJsonProductDirectoryAdapter = new DummyJsonProductDirectoryAdapter(
	globalThis.fetch.bind(globalThis),
);

const memoryBookmarkStoreAdapter = new MemoryBookmarkStoreAdapter();
const getProducts = new GetProducts(dummyJsonProductDirectoryAdapter);
const getBookmarks = new GetBookmarks(memoryBookmarkStoreAdapter);
const toggleBookmark = new ToggleBookmark(memoryBookmarkStoreAdapter);
const root = document.querySelector("#root");

const renderBookmarkAction = ({ id, title }: { id: string; title: string }) => {
	return (
		<BookmarkButton
			id={id}
			title={title}
		/>
	);
};

if (root) {
	createRoot(root).render(
		<StrictMode>
			<DesignSystemProvider language="en">
				<BookmarksProvider
					getBookmarks={getBookmarks}
					toggleBookmark={toggleBookmark}
				>
					<Page>
						<Stack
							alignItems="stretch"
							gap={8}
						>
							<Stack
								alignItems="flex-start"
								flexWrap="wrap"
								gap={4}
								justifyContent="space-between"
								orientation="horizontal"
							>
								<PageHeader
									title="Products"
									description="Browse the catalog and keep the products you like in your bookmarks."
								/>
								<BookmarksView />
							</Stack>
							<GetProductsView
								actionSlot={renderBookmarkAction}
								getProducts={getProducts}
							/>
						</Stack>
					</Page>
				</BookmarksProvider>
			</DesignSystemProvider>
		</StrictMode>,
	);
}
