# AGENTS.md

This repo is `hexagonal-architecture`: An hexagonal architecture example to implement testable and evolutive systems.
Scaffolded with `@adbayb/stack`; workflow scripts delegate to the `stack` binary.

> Extend any section below as rules emerge.

## Project overview

- `hexagonal-architecture`: An hexagonal architecture example to implement testable and evolutive systems.
- Repository: `git@github.com:adbayb/hexagonal-architecture.git` (`adbayb/hexagonal-architecture`).
- `hexagonal-architecture/`: private React catalog website; `src/modules/<module>/` holds one business capability with its own `hexagon/`, `adapters/`, and public `index.ts`; `src/hosts/` composes the modules. A module never imports another module. Work on one module at a time: only its `index.ts` and the hosts affect others. Tests are colocated with the code they exercise.
- Root configs: `oxlint.config.ts` extends the `@adbayb/stack` preset, `oxfmt.config.ts` re-exports its preset, `tsconfig.json` extends the shared preset, and `turbo.json` is local. Extend, don't replace.
- Workspace: `hexagonal-architecture` (`pnpm-workspace.yaml`, `saveExact`). Add nested `AGENTS.md` for package-specific rules; nearest wins.

## Instruction precedence

`AGENTS.md` applies to its subtree; nearest wins on conflicts. Repo rules override skill defaults; each skill owns its internal precedence.

## Bootstrap

- Match `devEngines` in root `package.json` (Node, pnpm) before running anything.
- Run `pnpm install --frozen-lockfile` after cloning; its lifecycle runs `stack install`.
- `stack install` writes `.git/hooks/pre-commit` (`stack fix` on staged files, then `git add -A`) and `commit-msg` (`stack check --filter commit`). Re-run if missing.

## Commands

Root scripts are thin wrappers; use them, not raw tools.

- `pnpm build` -> `stack build`: type-check and build the Vite website.
- `pnpm check` -> `stack check`: build + dependency/template/format/code checks; commit checks are separate (`--filter commit` or hook).
- `pnpm fix` -> `stack fix`: cached build, then oxlint + oxfmt autofix.
- `pnpm test` -> `stack test`: turbo tests, build first.
- `pnpm start` previews the production build; `pnpm watch` starts Vite for development.
- `pnpm migrate` -> `stack migrate`: bumps `@adbayb/stack` to latest, then 3-way merges its template changes; resolve conflict markers, keep intentional local edits.
- `pnpm clean` -> `stack clean`: removes git-ignored files and `node_modules/.cache`; keeps installed dependencies/`.env*`; never hand-delete `dist/`.
- `pnpm release:changelog` adds a changeset; `release:{version,snapshot,publish}` run only in `.github/workflows/continuous-delivery.yml`.

Focused: `pnpm check --filter <code|formatting> [files...]` (files only apply to these filters), `pnpm check --filter <dependency|template|commit>`, `pnpm fix [files...]`, `pnpm --filter <package> test`. CI: install -> build -> check -> test.

### Testing

- Use Vitest for tests.
- When a driven port has a shared `.contract.ts` helper, invoke it from the adapter and test-double `.test.ts` files.
- Run `pnpm check` and `pnpm test` before finishing; fix regressions, report pre-existing failures.
- Test design and baseline handling: `software-design` reference `testing-refactoring.md`.

## Code style guidelines

Use `pnpm fix` for formatting and lint autofixes; never hand-format.

Name files/folders in kebab-case unless tooling-mandated (`README.md`).

Follow the [README naming conventions](./README.md#components-and-naming-conventions): omit `-port` and `-adapter` from filenames, retain `Port` on port types and `Adapter` on driven adapter classes, and name use cases for their action without a `UseCase` suffix. Name driven adapters for their implementation (technology, data source, or mechanism) and port role.

Design/style defaults: the `software-design` skill (SKILL.md + references). Load the repo copy when present; otherwise ask before installing it (`pnpm dlx skills add adbayb/stack --skill software-design -g`). Add repo-specific rules here; if it cannot load, follow local conventions and ask before structural changes.

## Security considerations

- Never commit secrets; use env vars, keep `.env*` ignored, and never log/print them.
- Code-level security rules: `software-design` reference `security.md`.
- Pin devDependencies exactly (`saveExact`, `workspace:*` locally); use caret for `dependencies` and `peerDependencies` (`workspace:^` for local deps); peer ranges stay explicit. `stack check` enforces; review Renovate.

## PR instructions

- Conventional Commits for PR titles and commits (commitlint + hooks).
- Before review: required checks green; changeset for non-internal changes (`pnpm release:changelog`).
- Do not commit, push, force-push, or publish unless asked; preserve unrelated worktree edits.
