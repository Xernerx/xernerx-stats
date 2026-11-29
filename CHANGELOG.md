<!-- @format -->

## 1.0.18

### Patch Changes

- Add single-flight and idempotency guards to `XernerxStats` startup collector and interval poster to prevent duplicate telemetry pushes and duplicate interval registration when `fetchClientValues('user.id')` takes longer than a 5s collector tick.

## 1.0.17

### Patch Changes

- Link GitHub Packages (`npm.pkg.github.com`) publish step to canonical `${GITHUB_REPOSITORY}` with `GITHUB_TOKEN`.

## 1.0.16

### Patch Changes

- <!-- @format -->
  
  Authenticate `Xernerx/docs` clone in `.github/workflows/push.yml`.

## 1.0.15

### Patch Changes

- <!-- @format -->
  
  Update `packageManager` to `pnpm@12.21.0`.

## 1.0.14

### Patch Changes

- Use `@xernerx/extension-builder` from npm and extend `ExtensionBuilder` in `XernerxStats`.

## 1.0.13

### Patch Changes

- Simplify `StatsClient` API methods to direct keywords (`get`, `post`, `update`, `delete`) and update JSDoc comments and `README.md` documentation.

## 1.0.12

### Patch Changes

- Fix TypeDoc build (`tslib` & `CHANGELOG.md` project document), standardize named `BaseClient` export, and align `commit` / `ship` scripts and `.prettierignore`.

## 1.0.11

### Patch Changes

- <!-- @format -->

  Migrate build and release pipeline to pnpm and Changesets, add `StatsClient` for `/v1/bots/:id/stats` CRUD, support `dev`/`url` environment options, and fix error handling in `post`.

# @xernerx/stats
