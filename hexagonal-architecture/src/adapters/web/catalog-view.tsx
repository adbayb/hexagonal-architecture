import {
	Box,
	Button,
	Callout,
	Card,
	DesignSystemProvider,
	Drawer,
	EmptyState,
	Field,
	Grid,
	List,
	Page,
	PageHeader,
	Select,
	Skeleton,
	Stack,
	TextInput,
	Typography,
	VisuallyHidden,
} from "@adbayb/design-system";
import { useEffect, useRef, useState } from "react";
import { ProductsUnavailableError } from "../../hexagon";
import type { GetBookmarksPort, GetProductsPort, ToggleBookmarkPort } from "../../hexagon";

type Bookmark = Awaited<ReturnType<GetBookmarksPort["getBookmarks"]>>[number];

type CatalogViewProps = {
	readonly getBookmarks: GetBookmarksPort;
	readonly getProducts: GetProductsPort;
	readonly toggleBookmark: ToggleBookmarkPort;
};

type Product = Awaited<ReturnType<GetProductsPort["getProducts"]>>[number];

type Sort = Parameters<GetProductsPort["getProducts"]>[0]["sort"];

export const CatalogView = ({ getBookmarks, getProducts, toggleBookmark }: CatalogViewProps) => {
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<Sort>("default");
	const [items, setItems] = useState<readonly Product[]>([]);
	const [saved, setSaved] = useState<readonly Bookmark[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isOpen, setIsOpen] = useState(false);
	const [isPending, setIsPending] = useState(false);
	const [productError, setProductError] = useState("");
	const [bookmarkError, setBookmarkError] = useState("");
	const pending = useRef(false);
	const bookmarkRevision = useRef(0);

	useEffect(() => {
		let active = true;

		const updateProducts = async () => {
			try {
				const result = await getProducts.getProducts({ query, sort });

				if (active) {
					setItems(result);
					setProductError("");
					setIsLoading(false);
				}
			} catch (error: unknown) {
				if (active) {
					setItems([]);

					setProductError(
						error instanceof ProductsUnavailableError
							? "The catalog is currently unavailable. Try again later."
							: "Unable to load products",
					);

					setIsLoading(false);
				}
			}
		};

		void updateProducts();

		return () => {
			active = false;
		};
	}, [getProducts, query, sort]);

	useEffect(() => {
		let active = true;
		const revision = bookmarkRevision.current;

		const updateBookmarks = async () => {
			try {
				const result = await getBookmarks.getBookmarks();

				if (active && revision === bookmarkRevision.current) {
					setSaved(result);
				}
			} catch {
				if (active && revision === bookmarkRevision.current) {
					setBookmarkError("Unable to load bookmarks");
				}
			}
		};

		void updateBookmarks();

		return () => {
			active = false;
		};
	}, [getBookmarks]);

	const toggleProduct = async (item: Bookmark) => {
		if (pending.current) {
			return;
		}

		pending.current = true;
		bookmarkRevision.current += 1;
		setIsPending(true);

		try {
			await toggleBookmark.toggleBookmark(item);
			setSaved(await getBookmarks.getBookmarks());
			setBookmarkError("");
		} catch {
			setBookmarkError("Unable to update bookmarks");
		}

		pending.current = false;
		setIsPending(false);
	};

	const renderAction = (item: Bookmark) => {
		const isBookmarked = saved.some((bookmark) => {
			return bookmark.id === item.id;
		});

		return (
			<Button
				isDisabled={isPending}
				onPress={() => {
					void toggleProduct(item);
				}}
				variant="primary"
			>
				{isBookmarked ? "Remove" : "Bookmark"}
			</Button>
		);
	};

	const renderProducts = () => {
		if (isLoading) {
			return (
				<Skeleton
					height="200px"
					width="100%"
				/>
			);
		}

		if (items.length === 0) {
			return (
				!productError && (
					<EmptyState
						title="No products found"
						description="Try another search term."
					/>
				)
			);
		}

		return (
			<Grid
				alignItems="stretch"
				gap={4}
				minColumnWidth="220px"
			>
				{items.map((item) => {
					return (
						<Card
							key={item.id}
							title={item.title.toLocaleUpperCase()}
							eyebrow={new Intl.NumberFormat("en-US", {
								currency: "USD",
								style: "currency",
							}).format(item.price)}
							footer={renderAction(item)}
						>
							<Box
								as="img"
								alt={item.title.toLocaleUpperCase()}
								height="200px"
								src={item.thumbnail}
								unsafe_style={{ objectFit: "contain" }}
								width="100%"
							/>
						</Card>
					);
				})}
			</Grid>
		);
	};

	return (
		<DesignSystemProvider language="en">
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
						<Button
							onPress={() => {
								setIsOpen(true);
							}}
							variant="secondary"
						>{`Bookmarks (${saved.length})`}</Button>
						<VisuallyHidden>
							<output>{saved.length} bookmarks.</output>
						</VisuallyHidden>
						<Drawer
							title="Bookmarks"
							isOpen={isOpen}
							onClose={() => {
								setIsOpen(false);
							}}
						>
							<Stack
								alignItems="stretch"
								gap={4}
							>
								{bookmarkError && (
									<Callout variant="danger">{bookmarkError}</Callout>
								)}
								{saved.length === 0 ? (
									<Typography variant="caption">
										No bookmarks yet. Bookmark a product to find it back here.
									</Typography>
								) : (
									<List
										items={[...saved]}
										renderItem={(item) => {
											return (
												<Stack
													alignItems="center"
													gap={6}
													justifyContent="space-between"
													orientation="horizontal"
													paddingVertical={3}
												>
													<Typography variant="body">
														{item.title}
													</Typography>
													{renderAction(item)}
												</Stack>
											);
										}}
									/>
								)}
							</Stack>
						</Drawer>
					</Stack>
					<Card
						title="Filters"
						description="Narrow down the catalog."
					>
						<Grid
							gap={4}
							minColumnWidth="200px"
						>
							<Field label="Search products">
								<TextInput
									onChange={(value) => {
										if (value !== query) {
											setIsLoading(true);
											setQuery(value);
										}
									}}
									type="search"
									value={query}
								/>
							</Field>
							<Field label="Sort by price">
								<Select
									onChange={(value) => {
										const next =
											value === "ascending" || value === "descending"
												? value
												: "default";

										if (next !== sort) {
											setIsLoading(true);
											setSort(next);
										}
									}}
									options={[
										{ label: "Default", value: "default" },
										{ label: "Low to high", value: "ascending" },
										{ label: "High to low", value: "descending" },
									]}
									value={sort}
								/>
							</Field>
						</Grid>
					</Card>
					{productError && !isLoading && (
						<Callout variant="danger">{productError}</Callout>
					)}
					{bookmarkError && !isOpen && (
						<Callout variant="danger">{bookmarkError}</Callout>
					)}
					{renderProducts()}
				</Stack>
			</Page>
		</DesignSystemProvider>
	);
};
