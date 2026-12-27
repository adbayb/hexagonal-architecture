<div align="center">
    <h1>🏗️ Hexagonal architecture</h1>
    <strong>An hexagonal architecture example to implement testable and evolutive systems</strong>
</div>
<br>
<br>

## ✨ Features

The website implements the same example as [Clean Architecture](https://github.com/adbayb/clean-architecture): browse products from [DummyJSON](https://dummyjson.com/), search titles and brands, sort prices, and bookmark products. Open the bookmarks drawer to view or remove saved products. Bookmarks live in memory and disappear when the page is reloaded.

Search is case-insensitive and ignores surrounding whitespace. The default order is the order returned by DummyJSON; the other options sort prices low to high or high to low. Product prices are displayed in US dollars. The website displays loading, empty, and error states, hides old results while a request is pending, and ignores an older search response after a newer search begins.

<br>

## 🚀 Usage

Use the Node.js and pnpm versions in the root `package.json`.

1. Install the locked dependencies:

    ```bash
    pnpm install --frozen-lockfile
    ```

2. Start the development server and open the URL printed by Vite:

    ```bash
    pnpm watch
    ```

    The catalog requires access to `https://dummyjson.com/products/`. If the service is unavailable, the page displays an error. To build and preview the production website:

    ```bash
    pnpm build
    pnpm start
    ```

3. Run the isolated hexagon scenarios and the complete checks:

    ```bash
    pnpm --filter hexagonal-architecture test:hexagon
    pnpm test
    pnpm check
    ```

<br>

## 🌍 Ecosystem

The workspace uses the [Stack single-project template](https://github.com/adbayb/stack/tree/main/stack/templates/single-project), React, the [design system](https://github.com/adbayb/design-system), Vite, Vitest, pnpm and Turborepo.

The `catalog` and `bookmark` modules match those in [Clean Architecture](https://github.com/adbayb/clean-architecture), allowing a module-by-module comparison. Composition lives in `hosts/`, which Garrido de Paz's guide calls startup.

<br>

## 🏗️ Architecture

[Hexagonal architecture](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html), also called ports and adapters, lets drivers use the application independently of real-world devices. A driver starts a conversation through a driver port. The application starts its own conversations with external services through driven ports. The hexagon owns both kinds of port.

In [Alistair Cockburn's original description](https://alistair.cockburn.us/hexagonal-architecture/), the important boundary is **inside versus outside**: application behavior belongs inside, while technology-specific translations belong outside. Driver and driven describe who initiates a conversation, not which code is more important. A port expresses the purpose of that conversation; an adapter translates between the port and a particular technology. The hexagon shape provides room for multiple ports, not a requirement to have six.

The React view and the isolated tests are different drivers of the same application. Likewise, a product directory test double and the DummyJSON adapter can supply the same driven port. The application can therefore be exercised without React or the network. Swapping an adapter still requires integration testing: sharing a type does not prove that two implementations have the same behavior.

```mermaid
flowchart LR
    user["User"] -->|interacts with| products["GetProductsView<br/>driver adapter"]
    user -->|interacts with| bookmarks["BookmarksView, BookmarkButton<br/>driver adapters"]
    subgraph catalog["modules/catalog/"]
        products -->|calls| catalogDriver
        subgraph catalogHexagon["hexagon/"]
            catalogDriver["ports/driver/<br/>GetProductsPort"]
            catalogCases["use-cases/<br/>GetProducts"]
            catalogDomain["domain/<br/>Product"]
            catalogDriven["ports/driven/<br/>ProductDirectoryPort"]
            catalogDriver -. implemented by .-> catalogCases
            catalogCases -->|uses| catalogDomain
            catalogCases -->|depends on| catalogDriven
        end
        api["DummyJSON adapter"] -. implements .-> catalogDriven
    end
    subgraph bookmark["modules/bookmark/"]
        bookmarks -->|calls| bookmarkDriver
        subgraph bookmarkHexagon["hexagon/"]
            bookmarkDriver["ports/driver/<br/>GetBookmarksPort<br/>ToggleBookmarkPort"]
            bookmarkCases["use-cases/<br/>GetBookmarks<br/>ToggleBookmark"]
            bookmarkDomain["domain/<br/>Bookmark"]
            bookmarkDriven["ports/driven/<br/>BookmarkStorePort"]
            bookmarkDriver -. implemented by .-> bookmarkCases
            bookmarkCases -->|uses| bookmarkDomain
            bookmarkCases -->|depends on| bookmarkDriven
        end
        memory["In-memory bookmark adapter"] -. implements .-> bookmarkDriven
    end
    host["hosts/web/index.tsx<br/>composition"] -->|composes| catalog
    host -->|composes| bookmark
```

At runtime a use case calls an injected driven port, which forwards to an adapter. Isolated tests call the driver ports with test doubles instead of devices.

### Module boundaries and dependencies

A module groups one business capability: its hexagon, adapters, and tests. Modules do not import each other; the [web host](src/hosts/web/index.tsx) composes them through their public `index.ts` files. Modules are an organization choice, not a requirement of ports and adapters.

The hexagon depends on its own ports, not on adapters or devices. Views are driver adapters within their modules, and the host injects implementations. The [architecture test](src/architecture.test.ts) checks import boundaries; the [lint configuration](../oxlint.config.ts) also restricts device globals. These checks do not prove that adapters behave equivalently.

### Naming conventions

Paths are relative to `src/modules/<module>/`, except the host:

| Element            | File                                         | Example                                     |
| ------------------ | -------------------------------------------- | ------------------------------------------- |
| Entity             | `hexagon/domain/<entity>.ts`                 | `Product`, `Bookmark`                       |
| Driver port        | `hexagon/ports/driver/<verb>-<noun>-port.ts` | `GetProductsPort`                           |
| Driver port method | In the port                                  | `getProducts`                               |
| Use case           | `hexagon/use-cases/<verb>-<noun>.ts`         | `GetProducts`                               |
| Driven port        | `hexagon/ports/driven/<role>-port.ts`        | `ProductDirectoryPort`, `BookmarkStorePort` |
| Driven adapter     | `adapters/<tech>/<tech>-<role>-adapter.ts`   | `DummyJsonProductDirectoryAdapter`          |
| Test double        | In the use-case test                         | `BookmarkStoreDouble`                       |
| View               | `adapters/web/<name>-view.tsx`               | `GetProductsView`, `BookmarksView`          |
| Composition root   | `src/hosts/web/index.tsx`                    | Web entry point                             |

The driver port, its method, and its use case share the same intent: `GetProductsPort`, `getProducts`, and `GetProducts`. A driven adapter adds its technology to the port's role: `ProductDirectoryPort` becomes `DummyJsonProductDirectoryAdapter`.

Name ports for a purpose in the application's language, not a technology such as `HttpPort` or a bare entity such as `ProductPort`. Avoid vague suffixes such as `Service`, `Manager`, and `Impl`, and do not imply capabilities beyond the contract.

### Domain, use cases, and ports

The hexagon separates domain entities from use cases, an internal organization choice rather than a requirement of the pattern. Driver ports describe capabilities such as [`GetProductsPort`](src/modules/catalog/hexagon/ports/driver/get-products-port.ts); driven ports describe needs such as [`ProductDirectoryPort`](src/modules/catalog/hexagon/ports/driven/product-directory-port.ts) and [`BookmarkStorePort`](src/modules/bookmark/hexagon/ports/driven/bookmark-store-port.ts).

[`Product`](src/modules/catalog/hexagon/domain/product.ts) and [`Bookmark`](src/modules/bookmark/hexagon/domain/bookmark.ts) validate their data; use cases coordinate them through the ports. Prices use JavaScript numbers rather than exact monetary arithmetic, so financial calculations would need an explicit precision and rounding policy.

### Adapters and hosts

The [DummyJSON adapter](src/modules/catalog/adapters/dummy-json/dummy-json-product-directory-adapter.ts) uses the endpoint's default page, not the entire remote catalog. Each search or sort requests products again, with a ten-second timeout. Failed requests or invalid responses produce `ProductCatalogUnavailableError` with the original error as its cause; they do not appear as an empty catalog.

The [memory bookmark adapter](src/modules/bookmark/adapters/memory/memory-bookmark-store-adapter.ts) is shared by both bookmark use cases but is neither durable nor synchronized across tabs. Its read-then-write toggle is not atomic for multiple clients. The [web host](src/hosts/web/index.tsx) wires the adapters, use cases, and views.

### Class-based and functional implementations

Hexagonal architecture does not require classes. This implementation uses classes for entities, use cases, and driven adapters to make the named roles, implemented ports, constructor dependencies, and instance-owned state visible. This also follows the class-oriented examples in the companion repositories. React components remain functions.

Classes are a convention here, not a stronger architecture boundary by themselves. `implements` checks that the instance satisfies a port; it does not enforce a particular constructor signature or behavior. The entity constructors are public and their fields have no private members, so TypeScript can accept a structurally compatible object without running a constructor. `readonly` and `private` in these examples are TypeScript checks, not a guarantee of runtime immutability or secrecy.

| Concern          | Classes in this repository                                       | Functional alternative                                                                     |
| ---------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Port conformance | `class GetProducts implements GetProductsPort`                   | Return an object annotated as `GetProductsPort`.                                           |
| Dependencies     | Constructor arguments stored in fields                           | Factory arguments captured by closures.                                                    |
| State            | `MemoryBookmarkStoreAdapter` owns a private array                | A factory keeps an array in its closure.                                                   |
| Validation       | Entity constructor throws for invalid values                     | A factory validates before returning an object; callers must use it.                       |
| Substitution     | Inject an instance implementing the port                         | Inject an object implementing the same port.                                               |
| Trade-off        | Named instances and explicit roles; methods and `this` need care | Less class syntax and no instance `this`; closure state and factory use must remain clear. |

The following is an illustrative alternative, **not code shipped by this repository**. It replaces the corresponding class implementations; the existing ports, use-case behavior, view, and dependency direction stay the same. The examples use the current `Product`, `ProductDirectoryPort`, `BookmarkStorePort`, and `GetProductsPort` types.

For the snippets below, import the existing types from the hexagon entry points. The path assumes the snippets live at the repository root; adjust it to the file containing the alternative implementation:

```ts
import type {
	Bookmark,
	BookmarkStorePort,
	GetBookmarksPort,
	ToggleBookmarkPort,
} from "./hexagonal-architecture/src/modules/bookmark/hexagon";
import { ProductCatalogUnavailableError } from "./hexagonal-architecture/src/modules/catalog/hexagon";
import type {
	GetProductsPort,
	Product,
	ProductDirectoryPort,
} from "./hexagonal-architecture/src/modules/catalog/hexagon";
```

The existing constructor can be represented as a factory that returns a structurally compatible `Product`:

```ts
type ProductProperties = Pick<Product, "id" | "title" | "brand" | "price" | "thumbnail">;

const createProduct = (properties: ProductProperties): Product => {
	const { id, title, brand, price, thumbnail } = properties;

	if (!id.trim() || !title.trim() || !Number.isFinite(price) || price < 0) {
		throw new Error("A product requires an id, title, and non-negative price");
	}

	return {
		id,
		title,
		brand,
		price,
		thumbnail,
		matches: (query) => {
			const term = query.trim().toLowerCase();

			return (
				title.toLowerCase().includes(term) || brand?.toLowerCase().includes(term) === true
			);
		},
		summarize: () => ({ id, title, brand, price, thumbnail }),
	};
};

const createBookmark = ({ id, title }: Pick<Bookmark, "id" | "title">): Bookmark => {
	if (!id.trim() || !title.trim()) {
		throw new Error("A bookmark requires an id and title");
	}

	return { id, title, summarize: () => ({ id, title }) };
};
```

The factory copies the input fields into its closure. As with the current public class shape, a caller can still write another structurally compatible object without going through validation. Restricting construction would require a different contract, such as a private brand or an opaque module API; it is not implemented here.

A factory can implement the same driver port while closing over the driven port:

```ts
const createGetProducts = (productDirectory: ProductDirectoryPort): GetProductsPort => ({
	async getProducts({ query, sort }) {
		const matching = (await productDirectory.findAll()).filter((product) =>
			product.matches(query),
		);
		const ordered =
			sort === "default"
				? matching
				: matching.toSorted((left, right) =>
						sort === "ascending" ? left.price - right.price : right.price - left.price,
					);

		return ordered.map((product) => product.summarize());
	},
});
```

The returned object implements the driver port and depends on `ProductDirectoryPort`, not DummyJSON.

The other two use cases can be converted in the same way. They share the same driven port and preserve the current read-then-write toggle:

```ts
const createGetBookmarks = (bookmarkStore: BookmarkStorePort): GetBookmarksPort => ({
	async getBookmarks() {
		const bookmarks = await bookmarkStore.findAll();
		return bookmarks.map((bookmark) => bookmark.summarize());
	},
});

const createToggleBookmark = (bookmarkStore: BookmarkStorePort): ToggleBookmarkPort => ({
	async toggleBookmark(input) {
		const bookmark = createBookmark(input);
		const bookmarks = await bookmarkStore.findAll();

		if (bookmarks.some((current) => current.id === bookmark.id)) {
			await bookmarkStore.remove(bookmark.id);
			return;
		}

		await bookmarkStore.create(bookmark);
	},
});
```

The bookmark adapter can keep session state in a closure:

```ts
const createMemoryBookmarkStore = (): BookmarkStorePort => {
	let bookmarks: readonly Bookmark[] = [];

	return {
		async create(bookmark) {
			bookmarks = [...bookmarks.filter((current) => current.id !== bookmark.id), bookmark];
		},
		async findAll() {
			return [...bookmarks];
		},
		async remove(id) {
			bookmarks = bookmarks.filter((bookmark) => bookmark.id !== id);
		},
	};
};
```

Each call to `createMemoryBookmarkStore()` creates a separate store. A functional host calls it once and passes the resulting port to both bookmark use cases.

The HTTP adapter can also be a factory. This version performs the same shape checks and product construction as the class:

```ts
const createDummyJsonProductDirectory = (get: typeof fetch): ProductDirectoryPort => {
	const toProduct = (input: unknown): Product => {
		if (
			typeof input !== "object" ||
			input === null ||
			!("id" in input) ||
			!("title" in input) ||
			!("price" in input) ||
			!("thumbnail" in input) ||
			typeof input.id !== "number" ||
			typeof input.title !== "string" ||
			typeof input.price !== "number" ||
			typeof input.thumbnail !== "string" ||
			("brand" in input && input.brand !== undefined && typeof input.brand !== "string")
		) {
			throw new Error("The product service returned an invalid product");
		}

		return createProduct({
			id: String(input.id),
			title: input.title,
			brand: "brand" in input && typeof input.brand === "string" ? input.brand : undefined,
			price: input.price,
			thumbnail: input.thumbnail,
		});
	};

	const requestProducts = async (): Promise<readonly Product[]> => {
		const response = await get("https://dummyjson.com/products/", {
			signal: AbortSignal.timeout(10_000),
		});

		if (!response.ok) {
			throw new Error(`The product service returned HTTP ${response.status}`);
		}

		const body: unknown = await response.json();

		if (
			typeof body !== "object" ||
			body === null ||
			!("products" in body) ||
			!Array.isArray(body.products)
		) {
			throw new Error("The product service returned an invalid catalog");
		}

		return body.products.map((item: unknown) => toProduct(item));
	};

	return {
		async findAll() {
			try {
				return await requestProducts();
			} catch (error: unknown) {
				throw new ProductCatalogUnavailableError({ cause: error });
			}
		},
	};
};
```

In the functional alternative, the host would create and inject the port implementations, then compose the same views:

```tsx
const productDirectory = createDummyJsonProductDirectory(globalThis.fetch.bind(globalThis));
const bookmarkStore = createMemoryBookmarkStore();
const getProducts = createGetProducts(productDirectory);
const getBookmarks = createGetBookmarks(bookmarkStore);
const toggleBookmark = createToggleBookmark(bookmarkStore);

// Pass getProducts to GetProductsView, and getBookmarks and toggleBookmark to BookmarksProvider.
```

These snippets are not a second maintained implementation; adopting them requires replacing the classes and running the isolated, adapter, view, and host tests against the new wiring.

### Development and test strategy

[Garrido de Paz's development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html) starts with tests driving the isolated hexagon, then integrates real adapters. Tests are colocated with the code they exercise; for example, [`get-products.test.ts`](src/modules/catalog/hexagon/use-cases/get-products.test.ts) injects a directory double.

Adapter tests control network responses, and view tests use a simulated DOM; they do not prove the live API is available. The [bookmark store contract](src/modules/bookmark/hexagon/ports/driven/bookmark-store-port.contract.ts) is checked against both the adapter and its double. Run the isolated and complete suites using the commands in [Usage](#-usage).

### Relationship to Clean Architecture

Both approaches protect application rules from technology. This project groups each module around a hexagon and its ports; the [Clean Architecture example](https://github.com/adbayb/clean-architecture) uses feature and entity slices with separate layers. Its controller and presenter use input and output boundaries, while this example returns data through driver ports for views to format.

<br>

## 📚 Resources

- [Cockburn's original ports and adapters article](https://alistair.cockburn.us/hexagonal-architecture/): intent, inside/outside boundary, ports, adapters, and test harnesses.
- [Garrido de Paz's implementation guide](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html): [application design](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter1.html), [project structure](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter2.html), and [development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html). The guide describes a Java modular implementation; this repository uses one TypeScript package and explicit composition instead of Java services.
- [BlueZone](https://github.com/jmgarridopaz/bluezone): the guide's Java example.
- [BuckPal article](https://reflectoring.io/spring-hexagonal/) and [source](https://github.com/thombergs/buckpal): an example separating domain objects, use cases, ports, and adapters.
- [devonfw's hexagonal architecture guide](https://devonfw.github.io/docs/java/current/architecture/hexagonal_architecture.html): a core split into domain, ports, and use cases.
- [Clean Architecture](https://github.com/adbayb/clean-architecture): the companion website and a different approach to separating application rules from technology.
- [Stack single-project template](https://github.com/adbayb/stack/tree/main/stack/templates/single-project): the workspace bootstrap and tooling.

<br>

## ✍️ Contribution

See [CONTRIBUTING.md](https://github.com/adbayb/hexagonal-architecture/blob/main/CONTRIBUTING.md). Keep tests next to their code and keep the hexagon independent of adapters and devices.

<br>

## 📖 License

[MIT](https://github.com/adbayb/hexagonal-architecture/blob/main/LICENSE).

<br>
