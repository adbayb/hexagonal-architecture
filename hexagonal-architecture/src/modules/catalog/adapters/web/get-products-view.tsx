import {
	Box,
	Callout,
	Card,
	EmptyState,
	Field,
	Grid,
	Select,
	Skeleton,
	Stack,
	TextInput,
} from "@adbayb/design-system";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ProductCatalogUnavailableError } from "../../hexagon";
import type { GetProductsPort } from "../../hexagon";

type GetProductsViewProps = {
	readonly actionSlot: (product: Pick<Product, "id" | "title">) => ReactNode;
	readonly getProducts: GetProductsPort;
};

type Product = Awaited<ReturnType<GetProductsPort["getProducts"]>>[number];

type Sort = Parameters<GetProductsPort["getProducts"]>[0]["sort"];

export const GetProductsView = ({ actionSlot, getProducts }: GetProductsViewProps) => {
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<Sort>("default");
	const [items, setItems] = useState<readonly Product[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [productError, setProductError] = useState("");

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
						error instanceof ProductCatalogUnavailableError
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
							footer={actionSlot({ id: item.id, title: item.title })}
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
		<Stack
			alignItems="stretch"
			gap={8}
		>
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
			{productError && !isLoading && <Callout variant="danger">{productError}</Callout>}
			{renderProducts()}
		</Stack>
	);
};
