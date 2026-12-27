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

### Modular hexagonal architecture

This example combines [modular architecture](https://www.kamilgrzybek.com/blog/posts/modular-monolith-primer) with ports and adapters: each module groups one business capability, including its hexagon, adapters, and tests. Modules do not import each other; the [web host](src/hosts/web/index.tsx) composes them through their public `index.ts` files. Modules are an organization choice, not a requirement of ports and adapters.

The hexagon depends on its own ports, not on adapters or devices. Views are driver adapters within their modules, and the host injects implementations. The [architecture test](src/architecture.test.ts) checks import boundaries; the [lint configuration](../oxlint.config.ts) also restricts device globals. These checks do not prove that adapters behave equivalently.

Teams can own different modules, and developers or coding agents can work on separate modules in parallel with fewer files to understand and less risk of overlapping edits. Clear contracts and colocated behavior can support high cohesion and low coupling, provided contributors keep the boundaries intact. Changes to a module's public API or to the host still require coordination and integration testing.

The modules in this example ship as one application. Compared with [microservices](https://martinfowler.com/articles/microservices.html) or [micro frontends](https://martinfowler.com/articles/micro-frontends.html), this avoids separate service or frontend deployments and their associated integration and operational overhead. The trade-off is that teams deploy and roll back the application together; modules do not gain independent deployment or runtime isolation.

### Naming conventions

Paths are relative to `src/modules/<module>/`, except the host:

| Element            | Description                                                                                          | File                                         | Example                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------- |
| Entity             | Models domain data and enforces business invariants.                                                 | `hexagon/domain/<entity>.ts`                 | `Product`, `Bookmark`                       |
| Driver port        | An inbound port (API) defining how a driver requests application behavior.                           | `hexagon/ports/driver/<verb>-<noun>-port.ts` | `GetProductsPort`                           |
| Driver port method | Declares an operation, including its inputs and output, that a driver can invoke.                    | In the port                                  | `getProducts`                               |
| Use case           | Implements a driver port and coordinates domain behavior and driven ports.                           | `hexagon/use-cases/<verb>-<noun>.ts`         | `GetProducts`                               |
| Driven port        | An outbound port (SPI) defining a capability the application needs, such as reading or storing data. | `hexagon/ports/driven/<role>-port.ts`        | `ProductDirectoryPort`, `BookmarkStorePort` |
| Driven adapter     | Implements a driven port for a technology and translates between that technology and the port.       | `adapters/<tech>/<tech>-<role>-adapter.ts`   | `DummyJsonProductDirectoryAdapter`          |
| Test double        | Substitutes a dependency so tests can exercise behavior without the real device.                     | In the use-case test                         | `BookmarkStoreDouble`                       |
| View               | A driver adapter that turns user interactions into port calls and renders results.                   | `adapters/web/<name>-view.tsx`               | `GetProductsView`, `BookmarksView`          |
| Composition root   | Constructs and connects adapters and use cases, then starts the application.                         | `src/hosts/web/index.tsx`                    | Web entry point                             |

API means application programming interface; SPI means service provider interface. Inbound and outbound describe who initiates the interaction, not the direction data flows.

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

| Concern      | Classes                               | Functional alternative                  |
| ------------ | ------------------------------------- | --------------------------------------- |
| Dependencies | Constructor arguments and fields.     | Factory arguments captured by closures. |
| State        | Instance fields.                      | Values held in closures.                |
| Validation   | Entity constructors enforce rules.    | Factories validate before returning.    |
| Substitution | Inject an instance matching the port. | Inject an object matching the port.     |

For example, this illustrative factory replaces the [`GetBookmarks`](src/modules/bookmark/hexagon/use-cases/get-bookmarks.ts) class while keeping its ports. The import assumes the snippet is at the repository root:

```ts
import type {
	BookmarkStorePort,
	GetBookmarksPort,
} from "./hexagonal-architecture/src/modules/bookmark/hexagon";

const createGetBookmarks = (bookmarkStore: BookmarkStorePort): GetBookmarksPort => ({
	async getBookmarks() {
		const bookmarks = await bookmarkStore.findAll();
		return bookmarks.map((bookmark) => bookmark.summarize());
	},
});
```

Classes and factories do not enforce architectural boundaries by themselves. TypeScript's structural typing can accept an entity-shaped object without calling its constructor, and `readonly` and `private` do not guarantee runtime immutability or secrecy. Adopting the illustrative factory requires the same isolated and integration tests as the class implementation.

### Development and test strategy

[Garrido de Paz's development sequence](https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/chapter3.html) starts with tests driving the isolated hexagon, then integrates real adapters. Tests are colocated with the code they exercise; for example, [`get-products.test.ts`](src/modules/catalog/hexagon/use-cases/get-products.test.ts) injects a directory double.

Adapter tests control network responses, and view tests use a simulated DOM; they do not prove the live API is available. The [bookmark store contract](src/modules/bookmark/hexagon/ports/driven/bookmark-store-port.contract.ts) is checked against both the adapter and its double. Run the isolated and complete suites using the commands in [Usage](#-usage).

### Relationship to Clean Architecture

Both approaches protect application rules from technology. This project groups each module around a hexagon and its ports; the [Clean Architecture example](https://github.com/adbayb/clean-architecture) uses feature and entity slices with separate layers. Its controller and presenter use input and output boundaries, while this example returns data through driver ports for views to format.

Hexagonal architecture focuses on the inside/outside boundary and leaves the hexagon's internal structure open. This smaller set of prescribed concepts can make an implementation more straightforward to set up and learn, helping contributors onboard and make changes sooner. This implementation has fewer layers and indirections than the companion example, so there are fewer components to trace and wire. The difference depends on design choices: either approach can use more or fewer abstractions.

#### When to use hexagonal architecture

Ports and adapters are useful when application behavior needs to run without a UI or live service, or when a team expects to replace a technology. Tests can drive the hexagon with doubles, and a new adapter can translate another technology to the same port. Integration and contract tests remain necessary: a compatible type alone does not establish equivalent behavior.

The trade-offs are additional ports, adapters, mapping, and wiring, which can outweigh their value for simple or stable functionality. Following a call through those boundaries can also take more work. For coding agents, explicit contracts and isolated tests provide a focused place to make and check changes, but generated code still needs review and integration tests; the architecture does not guarantee correctness.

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
