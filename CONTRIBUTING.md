# Contributing

## 🥇 Your first contribution

Install the Node and pnpm versions in `package.json`, then run `pnpm install --frozen-lockfile`. Run the catalog using the commands in the [README](./README.md).

## 🗂️ Conventions

Use conventional commit messages. Run `pnpm check` and `pnpm test` before submitting changes. Keep the hexagon independent of adapters and devices.

## 👨‍🍳 Recipes

### How to add a module?

Use `hexagonal-architecture/src/modules/catalog` or `hexagonal-architecture/src/modules/bookmark` as the template.

1. Create `hexagonal-architecture/src/modules/<module>/` with `hexagon/domain`, `hexagon/ports/driver`, `hexagon/ports/driven`, and `hexagon/use-cases` folders, plus `adapters/` for the implementations outside the hexagon.
2. Start with tests driving the hexagon through its driver ports with test doubles, then integrate the real adapters (see the [README development and testing strategy](./README.md#development-and-testing-strategy)).
3. Expose the module through its public `index.ts` and compose it in `hexagonal-architecture/src/hosts/web` (modules never import each other).
4. Colocate tests with the code they exercise and run `pnpm check` and `pnpm test`.
