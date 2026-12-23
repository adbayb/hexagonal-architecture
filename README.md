<div align="center">
    <h1>🏗️ Hexagonal architecture</h1>
    <strong>A product catalog showing ports and adapters in TypeScript</strong>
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

The application structure and naming follow [Ma future commune](https://github.com/adbayb/ma-future-commune): one `hexagon/`, provider-oriented `adapters/`, and `startup/` for composition and views. The catalog and bookmarks demonstrate the same user-facing behavior as [Clean Architecture](https://github.com/adbayb/clean-architecture), using a different architecture for comparison.

<br>

## 🏗️ Architecture

### Goal and overall picture

[Hexagonal architecture](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html), also called ports and adapters, lets drivers use the application independently of real-world devices. A driver starts a conversation through a driver port. The application starts its own conversations with external services through driven ports. The hexagon owns both kinds of port.

```mermaid
flowchart LR
    user["User"] --> view["React catalog view<br/>driver"]
    tests["Acceptance tests<br/>driver"] --> driver
    view --> driver
    subgraph hexagon["hexagon/"]
        driver["ports/driver/<br/>GetProductsPort<br/>GetBookmarksPort<br/>ToggleBookmarkPort"]
        cases["use-cases/<br/>GetProducts<br/>GetBookmarks<br/>ToggleBookmark"]
        domain["domain/<br/>Product, Bookmark"]
        driven["ports/driven/<br/>ProductDirectoryPort<br/>BookmarkStorePort"]
        driver -. implemented by .-> cases
        cases --> domain
        cases --> driven
    end
    fake["Test doubles"] -. implement .-> driven
    api["DummyJSON adapter"] -. implements .-> driven
    memory["In-memory bookmark adapter"] -. implements .-> driven
    api --> dummy["DummyJSON API"]
    startup["startup/web/index.tsx<br/>composition"] --> view
    startup --> cases
    startup --> api
    startup --> memory
```

Solid arrows show source dependencies or driver calls; dotted arrows show implementations. At runtime a use case calls an injected driven port, which forwards to an adapter. The use case never imports the adapter or calls the network itself. The test driver calls the same driver ports with test doubles instead of devices.

```text
hexagonal-architecture/src/
  hexagon/
    domain/             Product and Bookmark entities
    ports/driver/       contracts exposed to drivers
    ports/driven/       contracts required from product and bookmark providers
    use-cases/          GetProducts, GetBookmarks, ToggleBookmark
    index.ts            hexagon entry point
  adapters/
    dummy-json/         product directory adapter
    memory/             session bookmark store adapter
  startup/
    web/
      index.tsx         creates adapters, composes the hexagon and starts React
      views/            catalog view and its browser test
  architecture.test.ts  checks source dependencies
```

Tests live beside the use cases, adapters, and view they exercise. `architecture.test.ts` checks that the hexagon cannot import devices or adapters, the domain stays inside its own directory, and driven adapters use only the hexagon entry point for relative imports.

### Domain, use cases, and ports

The hexagon separates domain entities from use cases, following the layouts illustrated by [Hombergs' BuckPal](https://reflectoring.io/spring-hexagonal/) and [devonfw](https://devonfw.github.io/docs/java/current/architecture/hexagonal_architecture.html). This split is an internal organization choice, not a requirement of the hexagonal pattern.

| Part                  | Responsibility                                                                   | Why it belongs there                                                            |
| --------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `Product`, `Bookmark` | Hold domain data and validate their invariants. `Product` matches a search term. | Rules stay independent of React, JSON and storage.                              |
| `GetProducts`         | Obtains products, filters them, and preserves or sorts their order.              | Search and sort are application behavior, usable by every driver.               |
| `GetBookmarks`        | Returns bookmark summaries.                                                      | Drivers receive plain data, not storage objects.                                |
| `ToggleBookmark`      | Checks whether a product is bookmarked, then creates or removes it.              | The toggle decision stays in the application, not the view or store.            |
| Driver ports          | Define the operations that a user or test can request.                           | A driver depends on a purpose-specific contract instead of a concrete use case. |
| Driven ports          | Define the product directory and bookmark operations needed by the use cases.    | The application defines its needs; providers adapt to them.                     |

Domain files export entity classes. Port files export their port type and keep supporting data types private. `hexagon/index.ts` exposes entity classes, port types, and use cases to adapters and startup. Constructors inject driven ports into the use cases; startup injects driver ports into the view. This is dependency inversion on both sides: the component initiating a call knows the port, not the concrete implementation.

### Adapters and startup

`DummyJsonProductDirectoryAdapter` implements `ProductDirectoryPort`. It requests the same products endpoint as the Clean Architecture example, checks the response, and constructs `Product` instances. HTTP failures, timeouts, malformed JSON, and invalid product data reject the request rather than masquerading as an empty catalog. The API's default page is used; this example does not implement pagination.

`MemoryBookmarkStoreAdapter` implements `BookmarkStorePort`. One instance is shared by the bookmark use cases for the lifetime of the page, so the catalog buttons and drawer see the same state. It is an in-process demonstration, not durable storage or a cross-tab synchronization mechanism. The view serializes bookmark actions while an operation is pending; the read-then-write toggle is not a transaction for a shared multi-client store.

`startup/web/index.tsx` constructs the driven adapters and use cases, passes their driver ports to `CatalogView`, and mounts React. The view is the browser driver: it translates user actions into port calls, formats prices and titles, and owns presentation state. Views receive dependencies from startup and do not import wiring. Supporting components do not need a separate port.

```mermaid
sequenceDiagram
    actor User
    participant View as CatalogView (driver)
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

For a bookmark, the view calls `ToggleBookmark`, which reads the driven store and creates or removes a `Bookmark`. The view then calls `GetBookmarks` and updates both the cards and the drawer. It ignores a late initial bookmark response once a toggle has started.

### Development and test strategy

[Garrido de Paz's development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html) starts with test cases as the first drivers. A hardcoded hexagon can establish the driver contract; the application is then completed against test doubles before real adapters are added. This repository shows the resulting stages rather than retaining a hardcoded implementation. The isolated scenarios remain regression tests after the real adapters are connected.

| Scope                                     | Driver and driven side                                           | What it verifies                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `hexagon/use-cases/*.test.ts`             | Test calls the real use case with in-memory doubles.             | Search, ordering, empty results, errors, and bookmark rules without real devices. |
| `adapters/**/*.test.ts`                   | Tests call the real adapter; the network response is controlled. | JSON mapping and failures, and session bookmark storage.                          |
| `startup/web/index.test.tsx`              | Browser startup runs with a controlled network response.         | Adapter wiring and the browser fetch receiver.                                    |
| `startup/web/views/catalog-view.test.tsx` | React view calls controlled use cases and data.                  | Search, bookmarks, loading, errors, and out-of-order responses.                   |
| `architecture.test.ts`                    | Test inspects imports.                                           | Dependency direction and the public hexagon entry point.                          |

Here "acceptance" means driving the isolated hexagon, not an end-to-end browser test. The browser test uses a simulated DOM and the adapter test controls HTTP responses; neither proves the availability of the live API. `pnpm build` also type-checks and bundles the real composition.

<br>

## ✍️ Contribution

See [CONTRIBUTING.md](./CONTRIBUTING.md). Keep tests next to their code and keep the hexagon independent of adapters and devices.

<br>

## 📖 License

[MIT](./LICENSE).

<br>
