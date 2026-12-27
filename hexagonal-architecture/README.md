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

At runtime a use case calls an injected driven port, which forwards to an adapter. Isolated tests, not drawn here, call the driver ports with test doubles instead of devices.

```text
hexagonal-architecture/src/
  modules/
    catalog/
      index.ts            module API, used by hosts
      hexagon/
        domain/           Product entity, domain error
        ports/driver/     GetProductsPort
        ports/driven/     ProductDirectoryPort
        use-cases/        GetProducts
        index.ts          hexagon entry point, used by the module's adapters
      adapters/
        dummy-json/       product directory adapter
        web/              GetProductsView, a browser driver adapter
    bookmark/
      index.ts            module API, used by hosts
      hexagon/            Bookmark, its ports, GetBookmarks, ToggleBookmark
      adapters/
        memory/           session bookmark store adapter
        web/              BookmarksView, BookmarkButton, and their shared state
  hosts/
    web/index.tsx         creates adapters and use cases, composes the modules, starts React
  architecture.test.ts    checks source dependencies
```

Tests live beside the use cases, adapters, and views they exercise; the bookmark store contract lives beside its port.

### Module boundaries and dependencies

A module groups one business capability: its hexagon, adapters, and tests. Modules are an organization choice, not a requirement of ports and adapters.

| Rule                                       | Reason                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| A module never imports another module.     | A change inside one module cannot break another, and each can be tested alone. |
| Hosts import a module only by `index.ts`.  | The module can reorganize its hexagon and adapters without changing hosts.     |
| The host composes modules.                 | The connection between capabilities stays visible in one place.                |
| Nothing is shared until duplication hurts. | A shared folder couples modules; this example has nothing that needs one.      |

The two modules meet only on the page. `GetProductsView` leaves room for an action in each product card through its `actionSlot` prop, and the host fills it with `BookmarkButton`. The catalog does not know that bookmarks exist, and the bookmark module receives only a product's ID and title.

If a use case ever needs data from another module, declare a driven port in the module that needs it, then implement that port in the host by calling the other module's driver port. This small bridge is the one adapter that belongs in a host, because only the host may know both modules. If the bridge is a class, export the port type from the module's `index.ts` so that it can implement it. The dependency stays explicit, and both hexagons stay isolated.

These boundaries let a team or coding agent work on one module and its tests, coordinating when its `index.ts` or a host changes. A small application does not need modules for that reason alone.

| Component      | Source dependencies                    | Runtime responsibility                               |
| -------------- | -------------------------------------- | ---------------------------------------------------- |
| Domain         | Other domain files only                | Validate and represent products and bookmarks.       |
| Driver port    | Types owned by the hexagon             | Declare an operation a driver can call.              |
| Use case       | Domain and hexagon-owned ports         | Implement a driver port and call driven ports.       |
| Driven port    | Domain types where needed              | Declare a capability the application requires.       |
| Driven adapter | Its hexagon entry point and technology | Implement a driven port and translate external data. |
| Driver adapter | Its hexagon entry point and technology | Translate user actions into driver-port calls.       |
| Module API     | Its hexagon entry point and adapters   | Export what hosts need to compose the module.        |
| Web host       | Module APIs                            | Compose implementations and start the driver.        |

Dependency direction is a source-code property. The runtime direction of a call can go outward: `GetProducts` calls `ProductDirectoryPort.findAll()`, which executes the injected adapter. The use case still imports the port, not the adapter. TypeScript's `implements` checks the shape of the class; it does not select or instantiate an implementation.

The [architecture test](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/architecture.test.ts) inspects production `.ts` and `.tsx` imports and re-exports, including literal dynamic imports and `require` calls. It enforces module isolation, adapter entry points, domain boundaries, and port direction: ports cannot depend on use cases or the opposite side, and the hexagon cannot import adapters or devices. It checks paths, not the behavior behind an interface: it does not prove that a port implementation is correct. Device globals such as `fetch` or `document` are covered separately by a lint rule in [`oxlint.config.ts`](https://github.com/adbayb/hexagonal-architecture/blob/main/oxlint.config.ts), which lists the globals the hexagon must not use. The web host composes both sides, but reaches them only through the module APIs. Test and contract files are excluded from the dependency scan, and production files must not import them. No production file may use `import.meta.glob`, whose imports cannot be checked. The hexagon must not use `import.meta` at all, because the bundler provides it, or contain `.tsx` files, because JSX depends on React without a written import.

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

The hexagon separates domain entities from use cases, following the layouts illustrated by [Hombergs' BuckPal](https://reflectoring.io/spring-hexagonal/) and [devonfw](https://devonfw.github.io/docs/java/current/architecture/hexagonal_architecture.html). This split is an internal organization choice, not a requirement of the hexagonal pattern.

| Part                  | Responsibility                                                                   | Why it belongs there                                                 |
| --------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `Product`, `Bookmark` | Hold domain data and validate their invariants. `Product` matches a search term. | Rules stay independent of React, JSON and storage.                   |
| `GetProducts`         | Obtains products, filters them, and preserves or sorts their order.              | Search and sort are application behavior, usable by every driver.    |
| `GetBookmarks`        | Returns bookmark summaries.                                                      | Drivers receive plain data, not storage objects.                     |
| `ToggleBookmark`      | Checks whether a product is bookmarked, then creates or removes it.              | The toggle decision stays in the application, not the view or store. |

Domain files export entity and error classes. Port files export only their port type and keep input and output types private; use cases and drivers derive those types from the ports. Each `hexagon/index.ts` exposes what the module's adapters and API use, including `Bookmark` as a type only. Each module's `index.ts` exposes what a host composes.

Driver ports describe the application's capabilities in its own language. They are distinct from React event handlers and HTTP endpoints. This project gives each operation a small port:

| Port                                                                                                                                                                        | Operation                       | Implementation   | Result                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------- | ---------------------------------------------- |
| [`GetProductsPort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/ports/driver/get-products-port.ts)        | `getProducts({ query, sort })`  | `GetProducts`    | Plain product summaries in the selected order. |
| [`GetBookmarksPort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/ports/driver/get-bookmarks-port.ts)     | `getBookmarks()`                | `GetBookmarks`   | Plain bookmark summaries.                      |
| [`ToggleBookmarkPort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/ports/driver/toggle-bookmark-port.ts) | `toggleBookmark({ id, title })` | `ToggleBookmark` | Completion or a rejected promise.              |

`GetProducts` delegates query matching to `Product` and sorts a new array when a price order is requested. `ToggleBookmark` constructs a validated bookmark before reading or changing the store.

Driven ports define what the application needs rather than adopting the API of an external device:

| Port                                                                                                                                                                           | Operations                                    | Real adapter                       | Test replacement                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- | ---------------------------------- | -------------------------------------------- |
| [`ProductDirectoryPort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/ports/driven/product-directory-port.ts) | `findAll()` returns domain products           | `DummyJsonProductDirectoryAdapter` | In-memory object in the get-products tests.  |
| [`BookmarkStorePort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/ports/driven/bookmark-store-port.ts)      | `findAll()`, `create(bookmark)`, `remove(id)` | `MemoryBookmarkStoreAdapter`       | `BookmarkStoreDouble` in the bookmark tests. |

`findAll` means all products made available by the configured directory. The DummyJSON implementation uses the endpoint's default page, so it does not promise the whole remote catalog. Creating a bookmark whose ID already exists replaces it; the [shared contract tests](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/ports/driven/bookmark-store-port.contract.ts) check this for both the adapter and the double. The memory bookmark adapter is the actual session storage used by the website, not a persistent database.

[`Product`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/domain/product.ts) requires a nonblank ID and title and a finite, non-negative price. It matches a search query against its title or optional brand, ignoring case and surrounding whitespace. [`Bookmark`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/domain/bookmark.ts) requires a nonblank ID and title. Their `summarize()` methods return the data needed by drivers.

The constructors validate when called; TypeScript's `readonly` fields provide compile-time protection, not runtime freezing. These examples use JavaScript numbers for dollar prices and do not implement exact monetary arithmetic. A system that performs financial calculations would need an explicit precision and rounding policy.

### Adapters and hosts

`DummyJsonProductDirectoryAdapter` implements `ProductDirectoryPort`. It requests the same products endpoint as the Clean Architecture example, checks the response, and constructs `Product` instances. HTTP failures, timeouts, malformed JSON, and invalid product data reject with the hexagon-owned `ProductCatalogUnavailableError` rather than masquerading as an empty catalog. The original failure is kept as its `cause`, for diagnostics only. The port contracts do not expose HTTP details, and the view chooses the wording shown to users.

`MemoryBookmarkStoreAdapter` implements `BookmarkStorePort`. One instance is shared by the bookmark use cases for the lifetime of the page, so the catalog buttons and drawer see the same state. It is an in-process demonstration, not durable storage or a cross-tab synchronization mechanism. The view serializes bookmark actions while an operation is pending; the read-then-write toggle is not a transaction for a shared multi-client store.

The views in each module's `adapters/web/` translate user actions into port calls, format prices and titles, and own presentation state. Supporting components do not need a separate port.

```mermaid
sequenceDiagram
    actor User
    participant View as GetProductsView (driver)
    participant UseCase as GetProducts (hexagon)
    participant Port as ProductDirectoryPort
    participant Adapter as DummyJSON adapter
    participant API as DummyJSON
    User->>View: search or change sort
    View->>UseCase: getProducts(query, sort)
    UseCase->>Port: findAll()
    Port->>Adapter: findAll()
    Adapter->>API: GET /products/
    API-->>Adapter: JSON
    Adapter-->>UseCase: Product entities
    UseCase-->>View: filtered product data
    View-->>User: formatted cards
```

For a bookmark, `BookmarksProvider` calls `ToggleBookmark`, which reads the driven store and creates or removes a `Bookmark`. It then calls `GetBookmarks`, which updates the button in each card and the drawer. It ignores a late initial bookmark response once a toggle has started.

Views belong in their module's `adapters/<technology>/`, not in a host. They receive driver ports as props and import their hexagon entry point, their own folder, React, and the design system. The host imports module APIs, React, and the design system; it selects implementations and arranges views. This separation allows views to run with test doubles or in different hosts. The architecture test also prevents adapters from reaching driven adapters directly; views placed in a host would escape that check.

The [web entry point](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/hosts/web/index.tsx) performs the composition:

1. Construct the product directory and one bookmark store.
2. Inject them into `GetProducts`, `GetBookmarks`, and `ToggleBookmark`.
3. Pass the use cases to `GetProductsView` and `BookmarksProvider` through driver-port props.
4. Fill the `actionSlot` of `GetProductsView` with `BookmarkButton`.
5. Mount the page when the root element exists.

The two bookmark use cases receive the same store instance. Creating separate instances would give them separate bookmark lists. The product adapter receives `globalThis.fetch.bind(globalThis)`: a browser's `fetch` needs its global receiver when called from the adapter. No dependency injection framework or service locator is involved.

`BookmarksProvider` owns the bookmark list, its errors, and pending actions, so that every button, the counter, and the drawer stay in sync. `GetProductsView` owns loading, errors, and search input. It guards against older search results replacing newer ones; it does not cancel the HTTP request when the input changes. Each search or sort invokes `GetProducts`, which asks the directory for products again. The adapter sets a ten-second request timeout.

Dependency inversion and constructor injection keep wiring in the host and use cases dependent on ports; adapters map external data at the boundary. The product directory is a purpose-specific port, not a general repository or database abstraction. The React view combines interaction and presentation state; unlike the companion Clean Architecture example, this project does not introduce separate controller, presenter, gateway, and data-source layers.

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

[Garrido de Paz's development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html) uses test cases as the first drivers. It separates completing the isolated hexagon from integrating real technologies:

| Stage | Driver | Hexagon   | Driven side | Purpose                                                   |
| ----- | ------ | --------- | ----------- | --------------------------------------------------------- |
| 1     | Test   | Hardcoded | None        | Establish the driver contract and test harness.           |
| 2     | Test   | Real      | Doubles     | Finish application behavior without real devices.         |
| 3     | Real   | Real      | Doubles     | Exercise the real driver independently of driven devices. |
| 4     | Test   | Real      | Real        | Exercise the driven integration using a test driver.      |
| 5     | Real   | Real      | Real        | Run the assembled application.                            |

These are recommended development stages, not five implementations retained in this repository. The hardcoded first stage is not retained. Isolated scenarios become regression tests once real adapters are connected.

For example, [`get-products.test.ts`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/use-cases/get-products.test.ts) injects an in-memory `ProductDirectoryPort` into the real `GetProducts`, calls the driver port, and asserts filtering, sorting, empty results, and errors. The test owns its product data and needs neither React nor DummyJSON. [`toggle-bookmark.test.ts`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/use-cases/toggle-bookmark.test.ts) uses one fake store across both bookmark use cases to check the resulting state.

| Scope                                              | Driver and driven side                                           | What it verifies                                                                  |
| -------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `modules/*/hexagon/use-cases/*.test.ts`            | Test calls the real use case with in-memory doubles.             | Search, ordering, empty results, errors, and bookmark rules without real devices. |
| `modules/*/adapters/{dummy-json,memory}/*.test.ts` | Tests call the real adapter; the network response is controlled. | JSON mapping and failures, and session bookmark storage.                          |
| `modules/catalog/adapters/web/*.test.tsx`          | `GetProductsView` calls controlled use cases and data.           | Search, product actions, loading, errors, and out-of-order responses.             |
| `modules/bookmark/adapters/web/*.test.tsx`         | Bookmark views call controlled use cases and data.               | The button, counter, and drawer staying in sync, and errors.                      |
| `hosts/web/index.test.tsx`                         | The web host runs with a controlled network response.            | Module composition, the shared bookmark store, and the browser fetch receiver.    |
| `architecture.test.ts`                             | Test inspects imports.                                           | Dependency direction, module isolation, and the public entry points.              |

Here "acceptance" means driving the isolated hexagon, not an end-to-end browser test. The browser tests use a simulated DOM and the adapter test controls HTTP responses; neither proves the availability of the live API. `pnpm build` also type-checks and bundles the real composition.

To add another driven technology, implement an existing driven port in its own adapter, map the external representation at that boundary, test success and failure behavior, and wire it in the host. Keep the existing isolated tests: they should not need the new device. A durable or shared bookmark store would also need an atomic toggle or another concurrency strategy; the current read-then-write operation alone is not sufficient for multiple clients.

To add another driver, call the existing driver ports from an adapter in the module's `adapters/<technology>/`, including any views, and provide a host in `hosts/<driver>/` that supplies its dependencies. Do not have the new driver call the product directory or bookmark store directly: that bypasses the use cases. Add driver-specific tests alongside the adapter.

To add application behavior, define the conversation at a driver port, write isolated scenarios using driven-port doubles, and implement the use case and domain changes before connecting any required real adapter. The current [architecture test](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/architecture.test.ts) checks part of the dependency rule; extend its checks if the layout or import conventions change.

### Relationship to Clean Architecture

Both approaches protect application rules from external technologies, but their vocabulary and internal organization differ. Hexagonal architecture emphasizes purposeful conversations through ports and swappable adapters around an inside/outside boundary. Clean Architecture describes a dependency rule and layers such as entities, use cases, interface adapters, and frameworks.

Both projects have the same `catalog` and `bookmark` modules, composed by a host, so the difference lies inside each module. Here a module contains one hexagon with domain and use-case directories, surrounded by adapters. In the [companion Clean Architecture project](https://github.com/adbayb/clean-architecture), a module contains feature and entity slices, each with its own layers. Its controller and presenter collaborate through input and output boundaries; this example returns plain data through driver ports and formats it in the view. Neither organization is implied merely by drawing a hexagon. In both, source dependencies and tests matter more than directory names alone.

This hexagonal implementation is lighter than the companion Clean Architecture project: it uses fewer layers, abstractions, and indirections. Hexagonal architecture is less prescriptive about the application's internal organization, though an implementation can still add complexity. Clean Architecture's additional separation can help organize complex business rules and use cases, at the cost of more components and wiring. Domain-driven design can complement either approach when the business domain warrants it.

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
