<div align="center">
    <h1>🏗️ Hexagonal architecture</h1>
    <strong>A hexagonal architecture example to implement testable and evolutive systems</strong>
</div>
<br>
<br>

## ✨ Overview

The website implements the same example as [Clean Architecture](https://github.com/adbayb/clean-architecture): browse products from [DummyJSON](https://dummyjson.com/), search titles and brands, sort prices, and bookmark products. Open the bookmarks drawer to view or remove saved products. Bookmarks live in memory and disappear when the page is reloaded.

Search is case-insensitive and ignores surrounding whitespace. The default order is the order returned by DummyJSON; the other options sort prices low to high or high to low. Product prices are displayed in US dollars. The website displays loading, empty, and error states, hides old results while a request is pending, and ignores an older search response after a newer search begins.

The workspace uses the [Stack single-project template](https://github.com/adbayb/stack/tree/main/stack/templates/single-project), React, the [design system](https://github.com/adbayb/design-system), Vite, Vitest, pnpm and Turborepo.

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

3. Run the complete checks:

    ```bash
    pnpm test
    pnpm check
    ```

<br>

## 🏗️ Architecture

[Hexagonal architecture](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html), also called ports and adapters, lets drivers use the application independently of real-world devices. A driver starts a conversation through a driver port. The application starts its own conversations with external services through driven ports. The hexagon owns both kinds of port.

In [Alistair Cockburn's original description](https://alistair.cockburn.us/hexagonal-architecture/), the important boundary is **inside versus outside**: application behavior belongs inside, while technology-specific translations belong outside. Driver and driven describe who initiates a conversation, not which code is more important. A port expresses the purpose of that conversation; an adapter connects it to a particular implementation, such as a technology, service, or in-memory store. The hexagon shape provides room for multiple ports, not a requirement to have six.

The React view and the isolated tests are different drivers of the same application. Likewise, a product directory test double and the DummyJSON adapter can supply the same driven port. The application can therefore be exercised without React or the network. Swapping an adapter still requires integration testing: sharing a type does not prove that two implementations have the same behavior.

### When hexagonal architecture fits

Ports and adapters are useful when application behavior needs to run without a UI or live service, or when a team expects to replace an implementation. Tests can drive the hexagon with doubles, and a new adapter can connect another technology or data source to the same port. Integration and contract tests remain necessary: a compatible type alone does not establish equivalent behavior.

The trade-offs are additional ports, adapters, mapping, and wiring, which can outweigh their value for simple or stable functionality. Following a call through those boundaries can also take more work. For coding agents, explicit contracts and isolated tests provide a focused place to make and check changes, but generated code still needs review and integration tests; the architecture does not guarantee correctness.

Hexagonal architecture and the [Clean Architecture example](https://github.com/adbayb/clean-architecture) both protect application rules from technology. The `catalog` and `bookmark` examples align, making module-by-module comparison possible. Clean Architecture uses feature and entity slices with separate layers; its controller and presenter use input and output boundaries, while this example returns data through driver ports for views to format.

Hexagonal architecture focuses on the inside/outside boundary and leaves the hexagon's internal structure open. Its smaller set of prescribed concepts can make an implementation more straightforward to set up and learn, helping contributors onboard and make changes sooner. This implementation has fewer layers and indirections than the Clean Architecture example, though either approach can use more or fewer abstractions depending on design choices.

When the code mostly validates, maps, and stores data, ports only forward calls. Prefer plain slices there, as in the [Vertical Slice Architecture example](https://github.com/adbayb/vertical-slice-architecture), which implements a similar catalog with the same modules.

### Overview

The host composes two modules. Each module contains a hexagon and adapters, with components inside or outside the application boundary.

The diagram shows how the catalog and bookmark modules apply these ideas:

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

#### Levels of organization

| Level     | Groups                                           | Main question                                                     | Dependency rule in this example                                                                          | Example                                                  |
| --------- | ------------------------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Module    | A business capability, its hexagon, and adapters | Which part of the business is this?                               | Modules do not import each other; the host composes their entry points.                                  | `catalog`, `bookmark`                                    |
| Hexagon   | Domain, use cases, and ports                     | Which application behavior is protected from external technology? | The hexagon does not depend on adapters or devices; adapters use its public API.                         | `catalog/hexagon`                                        |
| Component | A role inside or outside the hexagon             | How does behavior or an external interaction work?                | Use cases depend on ports; driven adapters implement driven ports and driver adapters call driver ports. | `GetProducts`, `ProductDirectoryPort`, DummyJSON adapter |

These are different levels, not interchangeable names for layers. A module can contain several use cases within one hexagon here. In the [Clean Architecture example](https://github.com/adbayb/clean-architecture), modules instead contain feature and entity slices with layers inside them. In the [Vertical Slice Architecture example](https://github.com/adbayb/vertical-slice-architecture), a feature slice groups one request and its UI, and can call an external service directly without ports and adapters. Ports and adapters can also be organized per capability, but this implementation does not have separate feature-slice folders.

#### Folder structure

The folders mirror the levels above: each module groups one capability's domain, application logic, ports, and adapters:

```text
src/                                      # Application source
├── modules/                              # Business capabilities
│   ├── bookmark/                         # Toggle bookmarks and render bookmark views
│   │   ├── hexagon/                      # Business rules, use cases, and ports
│   │   │   ├── domain/                   # Bookmark domain model
│   │   │   ├── ports/                    # Application interaction contracts
│   │   │   │   ├── driver/               # Inbound contracts
│   │   │   │   └── driven/               # Outbound contracts
│   │   │   └── use-cases/                # Bookmark application operations
│   │   └── adapters/                     # Implementations outside the hexagon
│   │       ├── memory/                   # In-memory bookmark store
│   │       └── web/                      # React driver adapters
│   └── catalog/                          # Retrieve, search, sort, and display products
│       ├── hexagon/                      # Catalog business rules, use cases, and ports
│       │   ├── domain/                   # Product domain model
│       │   ├── ports/                    # Application interaction contracts
│       │   │   ├── driver/               # Inbound contracts
│       │   │   └── driven/               # Outbound contracts
│       │   └── use-cases/                # Catalog application operations
│       └── adapters/                     # Implementations outside the hexagon
│           ├── dummy-json/               # Remote product directory
│           └── web/                      # React driver adapters
└── hosts/                                # Application entry points
    └── web/                              # Wires both modules and starts the web app
```

#### Runtime flows

At runtime, the view calls the driver port, `GetProducts` calls the driven port, and the injected DummyJSON adapter retrieves products. Source dependencies point differently: adapters depend on the hexagon's API, while the use case depends on its own ports rather than on the adapter. The architecture test checks these import boundaries.

The bookmark button triggers the toggle use case through its driver port; the use case reads and updates the memory adapter through the driven store port. The bookmark provider then reloads the list through the query port.

Isolated tests can call the same driver ports with test doubles instead of devices.

#### Design principles

- Keep application behavior inside the hexagon and keep frameworks, devices, and external services outside it.
- Express ports as application purposes, not technologies or implementation details. A driver port describes a capability the application offers; a driven port describes a capability the application needs.
- Keep use cases independent of UI and infrastructure. Use ports to request and expose behavior, and inject implementations from a composition root.
- Keep adapters thin around external concerns. Translate data and protocols without taking over domain rules or use-case orchestration.
- Depend on abstractions, not on concrete adapters or devices. The hexagon can own the contracts that adapters implement.
- Test the hexagon in isolation with test doubles, then test adapters and composition with integration or contract tests. Passing types does not prove equivalent behavior.
- Use modules for distinct business capabilities when boundaries improve ownership and evolution. Modules never import each other, not even their public APIs; a host composes them.
- Choose abstraction only when it protects likely variation or testability. Ports and adapters add structure and indirection that simple stable code may not need.

### Modules

This example combines [modular architecture](https://www.kamilgrzybek.com/blog/posts/modular-monolith-primer) with ports and adapters: each module groups one business capability, including its hexagon, adapters, and tests. `catalog` retrieves, searches, sorts, and displays products; `bookmark` toggles and stores bookmarks and provides their views. Modules do not import each other; the [web host](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/hosts/web/index.tsx) composes them through their public `index.ts` files. Garrido de Paz's guide calls this composition startup.

Ports and adapters do not require modules, but for an application with more than one distinct business capability, modular architecture should be the default. Keeping each capability's code and tests together supports clear ownership, focused changes, and parallel work. Modules should represent business capabilities rather than every component or technical layer.

The hexagon depends on its own ports, not on adapters or devices. Views are driver adapters within their modules, and the host injects implementations. Clear contracts and colocated behavior can support high cohesion and low coupling, provided contributors keep the boundaries intact. Changes to a module's public API or to the host still require coordination and integration testing.

The modules in this example ship as one application. Compared with [microservices](https://martinfowler.com/articles/microservices.html) or [micro frontends](https://martinfowler.com/articles/micro-frontends.html), this avoids separate service or frontend deployments and their associated integration and operational overhead. The trade-off is that teams deploy and roll back the application together; modules do not gain independent deployment or runtime isolation.

Each module can choose its own inner structure behind its `index.ts`. Both modules here use a hexagon so they can be compared, but a module without application rules could keep [flat slices](https://github.com/adbayb/vertical-slice-architecture). When a single capability of a flat module has rules to isolate, its slice folder can hold `hexagon/` and `adapters/` while its neighbors stay flat. The architecture test and the lint configuration expect one hexagon per module, so extend them before mixing structures.

The [folder structure](#folder-structure) above shows the module, hexagon, adapter, and host folders.

#### Shared code

This example has no cross-module shared directory. Keep code in its owning module until multiple modules need the same behavior; some duplication is cheaper than coordinating a premature abstraction. Use cases within a module can share its domain and ports without introducing a cross-module dependency.

If several modules need the same stable, domain-independent primitive, such as a small pure formatting or validation function with identical semantics, a narrowly scoped shared entry point can be an alternative to duplication. Low update frequency reduces coordination but does not remove coupling: agree on ownership and test the consumers when its contract changes. Avoid a catch-all utility module, shared mutable state, and business models whose meaning differs between modules. An intentionally shared domain model is a separate shared-kernel decision that requires coordination between its owners.

Place such code under `hexagonal-architecture/src/shared/<slice>/`, alongside `modules/` and `hosts/`. Name each shared slice with a singular noun or noun phrase describing its responsibility, in kebab-case, for example `shared/text-normalization/`. Expose its supported API through its own `index.ts`; keep unrelated primitives in separate slices rather than a single shared barrel. A shared slice is a grouping of shared code, not another hexagon.

This is guidance for a future need, not a directory or exception implemented here. The architecture test currently rejects module imports outside their own module. Before adding shared code, adapt the test and verify that allowed shared imports pass while cross-module imports still fail. Keep the hexagon independent of technology-specific helpers.

#### Interaction patterns

| Need                                      | Pattern                                                                                                     | Trade-off                                                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Share domain behavior within a module     | Use cases depend on their module's domain and ports; the host supplies driven adapters.                     | A change to a shared domain contract or port can affect several use cases.                      |
| Place one module's UI inside another      | The host supplies the catalog view's action slot with the bookmark button.                                  | The host must wire and test the composition.                                                    |
| Pass data between modules                 | The host can map public contracts into each module's vocabulary.                                            | Keep mapping simple and business rules in their owning modules.                                 |
| Connect module behavior                   | A consumer-owned driven port can be implemented by a host-owned adapter wired to the provider's public API. | The contract and wiring require coordination; this example does not implement this integration. |
| Share a generic primitive between modules | A small shared entry point can serve real consumers, after the boundary rules are adapted.                  | Changes require coordination; this example does not implement one.                              |

These are modularity choices, not requirements of hexagonal architecture. A direct dependency on a stable public contract can be simpler when the benefit outweighs coupling, but it would require relaxing this repository's current rules. Events can support independent reactions when eventual consistency is acceptable; they also need explicit delivery, duplicate-handling, and ordering decisions. Do not introduce a bus solely to avoid an import.

#### Single-module applications

With only one identified module, omit the `modules/` level: a folder with a single child adds nesting without separating anything. Capabilities belong to the same module when they share a language, data, and an owner, and usually change together. A second module that is only planned does not count.

`src/shared/` is optional in a single-module application. Keep shared business behavior in the hexagon, and keep helpers local until multiple consumers need the same stable, domain-independent primitive. If such a need arises, the shared slice layout described above also applies here; the hexagon must remain independent of technology-specific helpers.

Flattening removes the module level and its `index.ts`, not the hexagon. Keep `hexagon/` and `adapters/` as separate folders, so the boundary between inside and outside stays visible:

```text
src/                              # application source
├── hexagon/                      # application behavior
│   ├── index.ts                  # hexagon API
│   ├── domain/                   # domain models and rules
│   ├── ports/                    # application contracts
│   │   ├── driver/               # capabilities the application offers
│   │   └── driven/               # capabilities the application needs
│   └── use-cases/                # application use cases
├── adapters/                     # technology-specific implementations
│   ├── web/                      # React views
│   ├── dummy-json/               # product directory adapter
│   └── memory/                   # in-memory bookmark store adapter
├── shared/                       # optional shared primitives
└── hosts/                        # application entry points and composition
    └── web/                      # web host
```

The host then imports `hexagon/index.ts` and the adapter files directly. Adapt both checks, which locate the hexagon under `modules/<module>/`: in the architecture test, update the paths and let hosts import `hexagon/index.ts` and `adapters/`; in the lint configuration, update the glob, otherwise the device-global restriction silently stops applying. When a second module is identified, move `hexagon/` and `adapters/` into `modules/<module>/` and add its `index.ts`.

If adding `src/shared/`, also adapt the architecture test to allow its entry points where appropriate. Verify allowed shared imports and the hexagon's independence from adapters and devices.

### Hexagon

Each module in this example has one `hexagon/`, which owns its domain models, use cases, and driver and driven ports. This is the inside of the boundary: it expresses application behavior without depending on adapters or devices. The module is the larger business boundary; its hexagon is the boundary protecting that module's application behavior.

The hexagon separates domain entities from use cases, an internal organization choice rather than a requirement of the pattern. Driver ports describe capabilities such as [`GetProductsPort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/ports/driver/get-products.ts); driven ports describe needs such as [`ProductDirectoryPort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/ports/driven/product-directory.ts) and [`BookmarkStorePort`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/ports/driven/bookmark-store.ts).

### Adapters

Adapters live outside the hexagon, within their module. Driver adapters initiate interactions with a driver port, as `GetProductsView` does; driven adapters implement a driven port, as `DummyJsonProductDirectoryAdapter` does. The host creates and connects these implementations through module entry points.

### Components and naming conventions

[`Product`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/domain/product.ts) and [`Bookmark`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/domain/bookmark.ts) validate their data; use cases coordinate them through the ports. Prices use JavaScript numbers rather than exact monetary arithmetic, so financial calculations would need an explicit precision and rounding policy.

The [DummyJSON adapter](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/adapters/dummy-json/dummy-json-product-directory.ts) uses the endpoint's default page, not the entire remote catalog. Each search or sort requests products again, with a ten-second timeout. Failed requests or invalid responses produce `ProductCatalogUnavailableError` with the original error as its cause; they do not appear as an empty catalog.

The [memory bookmark adapter](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/adapters/memory/memory-bookmark-store.ts) is shared by both bookmark use cases but is neither durable nor synchronized across tabs. Its read-then-write toggle is not atomic for multiple clients.

Paths are relative to `src/modules/<module>/`, except the host:

| Element            | Description                                                                                          | File                                                   | Example                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------- |
| Entity             | Models domain data and enforces business invariants.                                                 | `hexagon/domain/<entity>.ts`                           | `Product`, `Bookmark`                       |
| Driver port        | An inbound port (API) defining how a driver requests application behavior.                           | `hexagon/ports/driver/<verb>-<noun>.ts`                | `GetProductsPort`, `GetBookmarksPort`       |
| Driver port method | Declares an operation, including its inputs and output, that a driver can invoke.                    | In the port                                            | `getProducts`                               |
| Use case           | Implements a driver port and coordinates domain behavior and driven ports.                           | `hexagon/use-cases/<verb>-<noun>.ts`                   | `GetProducts`                               |
| Driven port        | An outbound port (SPI) defining a capability the application needs, such as reading or storing data. | `hexagon/ports/driven/<role>.ts`                       | `ProductDirectoryPort`, `BookmarkStorePort` |
| Driven adapter     | Implements a driven port for a technology, data source, or other implementation.                     | `adapters/<implementation>/<implementation>-<role>.ts` | `DummyJsonProductDirectoryAdapter`          |
| Test double        | Substitutes a dependency so tests can exercise behavior without the real device.                     | In the use-case test                                   | `BookmarkStoreDouble`                       |
| View               | A driver adapter that turns user interactions into port calls and renders results.                   | `adapters/web/<name>-view.tsx`                         | `GetProductsView`, `BookmarksView`          |
| Composition root   | Constructs and connects adapters and use cases, then starts the application.                         | `src/hosts/web/index.tsx`                              | Web entry point                             |

API means application programming interface; SPI means service provider interface. Inbound and outbound describe who initiates the interaction, not the direction data flows.

The driver port, its method, and its use case share the same intent: `GetProductsPort`, `getProducts`, and `GetProducts`. Port types and driven adapter classes retain their `Port` and `Adapter` suffixes in both modules. A driven adapter adds its implementation to the port's role: `ProductDirectoryPort` becomes `DummyJsonProductDirectoryAdapter`. The implementation name can identify a technology, a data source, or a mechanism such as in-memory storage.

Name ports for a purpose in the application's language, not a technology such as `HttpPort` or a bare entity such as `ProductPort`. Avoid vague suffixes such as `Service`, `Manager`, and `Impl`, and do not imply capabilities beyond the contract.

### Implementation choices

#### Development and testing strategy

[Garrido de Paz's development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html) starts with tests driving the isolated hexagon, then integrates real adapters. Tests are colocated with the code they exercise; for example, [`get-products.test.ts`](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/catalog/hexagon/use-cases/get-products.test.ts) injects a directory double.

The [architecture test](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/architecture.test.ts) checks module import boundaries, and the [lint configuration](https://github.com/adbayb/hexagonal-architecture/blob/main/oxlint.config.ts) restricts device globals. These checks do not prove that adapters behave equivalently. Adapter tests control network responses, and view tests use a simulated DOM; they do not prove the live API is available. The [bookmark store contract](https://github.com/adbayb/hexagonal-architecture/blob/main/hexagonal-architecture/src/modules/bookmark/hexagon/ports/driven/bookmark-store.contract.ts) is checked against both the adapter and its double. Run the complete suite using the commands in [Usage](#-usage).

#### Class-based and functional approaches

Hexagonal architecture does not require classes. This implementation uses classes for entities, use cases, and driven adapters to make the named roles, implemented ports, constructor dependencies, and instance-owned state visible. This also follows the class-oriented Clean Architecture examples. React components remain functions.

| Concern          | Classes in this repository                                       | Functional alternative                                                                     |
| ---------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Port conformance | `class GetProducts implements GetProductsPort`                   | Return an object annotated as `GetProductsPort`.                                           |
| Dependencies     | Constructor arguments stored in fields                           | Factory arguments captured by closures.                                                    |
| State            | `MemoryBookmarkStoreAdapter` owns a private array                | A factory keeps an array in its closure.                                                   |
| Validation       | Entity constructor throws for invalid values                     | A factory validates before returning an object; callers must use it.                       |
| Substitution     | Inject an instance implementing the port                         | Inject an object implementing the same port.                                               |
| Trade-off        | Named instances and explicit roles; methods and `this` need care | Less class syntax and no instance `this`; closure state and factory use must remain clear. |

The following illustrative alternative is **not code shipped by this repository**. It replaces the classes while keeping the existing ports, use-case behavior, view, and dependency direction.

The import paths assume the snippets live at the repository root:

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

##### Functional entities

Factories can validate and create entities:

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

As with the current public class shape, a caller can construct a compatible object without going through validation.

##### Functional use cases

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

The bookmark use cases share a driven port and preserve the current read-then-write toggle:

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

##### Functional driven adapters and composition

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

Adopting these factories requires running the isolated, adapter, view, and host tests against the new wiring.

<br>

## 📚 Resources

- [Cockburn's original ports and adapters article](https://alistair.cockburn.us/hexagonal-architecture/): intent, inside/outside boundary, ports, adapters, and test harnesses.
- [Garrido de Paz's implementation guide](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html): [application design](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter1.html), [project structure](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter2.html), and [development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html). The guide describes a Java modular implementation; this repository uses one TypeScript package and explicit composition instead of Java services.
- [BlueZone](https://github.com/jmgarridopaz/bluezone): the guide's Java example.
- [BuckPal article](https://reflectoring.io/spring-hexagonal/) and [source](https://github.com/thombergs/buckpal): an example separating domain objects, use cases, ports, and adapters.
- [devonfw's hexagonal architecture guide](https://devonfw.github.io/docs/java/current/architecture/hexagonal_architecture.html): a core split into domain, ports, and use cases.
- [Clean Architecture](https://github.com/adbayb/clean-architecture): a website showing a different approach to separating application rules from technology.
- [Vertical Slice Architecture](https://github.com/adbayb/vertical-slice-architecture): a similar website whose slices need no ports or layers.
- [Stack single-project template](https://github.com/adbayb/stack/tree/main/stack/templates/single-project): the workspace bootstrap and tooling.

<br>

## ✍️ Contribution

See [CONTRIBUTING.md](https://github.com/adbayb/hexagonal-architecture/blob/main/CONTRIBUTING.md). Keep tests next to their code and keep the hexagon independent of adapters and devices.

<br>

## 📖 License

[MIT](https://github.com/adbayb/hexagonal-architecture/blob/main/LICENSE).

<br>
