# AGENTS.md

Angular 19 workspace (CLI ~19.2.27, TypeScript ~5.5.4, ng-packagr 19, eslint 8 + @angular-eslint 19). Three projects in `angular.json`:

- `AngularMyDatePicker` — the library (`projects/angular-mydatepicker`), published to npm as `@npeersab/angular-mydatepicker` (this repo is a fork of kekeh/angular-mydatepicker)
- `angular-mydatepicker-example` — demo app (sources in `example/`; with `defaultProject` removed in 0.18.0, bare `ng build`/`ng serve` resolve it from the cwd)
- `angular-mydatepicker-example-e2e` — Protractor e2e (`e2e/`)

## Setup (verified on Node 22 / npm 10)

- `npm install` — plain, no flags. `package-lock.json` is gitignored (no lockfile committed). **On a major Angular bump, wipe BOTH `node_modules` and the lockfile** (`rm -rf node_modules && rm -f package-lock.json`) before installing — a stale `node_modules` alone can poison npm's resolver (0.23.0: ERESOLVE against the stale Angular 18 tree even after the lockfile was deleted). The one residual warning is benign: an `@angular/build`→`karma` peer override (`@angular/build` is a transitive dep of build-angular for the esbuild builders this house does not use; the webpack karma builder on the root's hard-pinned karma ~6.3 is unaffected).
- All pins are manual — the house never runs `ng update`. Pattern: strict tildes on the current minor (reproducibility); TypeScript at the peer-floor minor of the toolchain's range (the v19 range is `>=5.5 <5.9` → `~5.5.4`). ng-packagr injects `tslib ^2.3.0` as the published package's only dependency. No `tsickle` (removed 0.13.0); no deep `zone.js/dist/*` imports anywhere.
- Lint: eslint ~8.57.1 + `@typescript-eslint` ~7.11.0 + `@angular-eslint` ~19.8.1 (eslint 9/10 are in-range but the house stays on 8). Single root `.eslintrc.json`: `eslint:recommended` + `plugin:@angular-eslint/recommended` + `plugin:@typescript-eslint/recommended` for `*.ts`, `plugin:@angular-eslint/template/recommended` for `*.html`. Two deliberate opt-outs (dev-only config, not published): the selector-prefix rules (current selectors don't conform) and `@angular-eslint/prefer-standalone` — 19.x promoted it into `recommended`, and it flags every explicit `standalone: false` this NgModule-based library requires (its `allowExplicitStandalone` option only governs redundant `standalone: true`).
- Library build: built-in `@angular-devkit/build-angular:ng-packagr` builder, ng-packagr ~19.2.0. The registry's `@angular/build:library` deprecation notice is declined, along with `use-application-builder`. **ng-packagr 19 drops the legacy `esm2022/` per-file tree**: dist is a single `fesm2022/` bundle plus `lib/` type declarations, `typings` → `index.d.ts`, `exports` reduced to `types`/`default`, `sideEffects: false`. Consumers unaffected.
- `NODE_OPTIONS=--openssl-legacy-provider` stays on the ng build/serve/test commands and the CI `env` as a harmless convention, but it is **inert on the v19 toolchain**: webpack 5.105.0 (pinned by build-angular 19.2.27) still defaults `output.hashFunction` to md4, but webpack 5 implements md4 through an embedded WebAssembly module — OpenSSL-independent (verified: library build, demo build, serve and the 73-spec suite all complete without the flag on Node 22 / OpenSSL 3). Angular 19 engines: `^18.19.1 || ^20.11.1 || >=22.0.0`; this repo runs Node 22.
- Root `tsconfig.json` `target` is `es2015`; the library pins its own `target: es2015` in `tsconfig.lib.json`. Angular 13 removed differential loading (single-bundle demo); from v16 the CLI overrides the demo build's target to ES2022 and prints an informational warning — left as-is (house prefers minimal diffs).
- The demo build is production-by-default (`defaultConfiguration: "production"` on build, `"development"` on serve); `--prod` is deprecated — use `--configuration production` or nothing.
- Green on the v19 toolchain: `npm run test-lib` (73 specs), `npm run build-lib`, `npm run lint-lib`, and the demo build all pass.

## Commands

- `npm start` — serve demo app on :4200 (needs the OpenSSL flag; serves the `development` configuration by default). The demo imports the library **from source** (`example/app/app.module.ts` → `../../projects/angular-mydatepicker/src/public-api`), so no library build is needed for demo development.
- `npm run test-lib` — library unit tests (Karma + Jasmine, ChromeHeadless, single run; Chrome must be installed).
- `npm run lint-lib` — eslint over the library only (`ng lint AngularMyDatePicker`, via `@angular-eslint/builder:lint`); lints `projects/angular-mydatepicker/src/**/*.ts` + `**/*.html`.
- `npm run build-lib` — ng-packagr build into `dist/angular-mydatepicker`, then `scripts/copy-artifacts.js` copies LICENSE/CHANGELOG/README into it. `npm run build-all` additionally builds the demo app.
- There are no plain `test`/`lint` scripts — the `-lib` suffix is required. Bare `ng build`/`ng test` target the demo app, not the library; library commands need the `AngularMyDatePicker` positional argument (mind the casing).
- Publish flow: `npm run build-lib`, then `npm pack`/`npm publish` from `dist/angular-mydatepicker` (published name: `@npeersab/angular-mydatepicker`). Two traps: (1) `scripts/copy-artifacts.js` strips the `prepublishOnly` Ivy publish guard if ng-packagr injects one — the package is intentionally Ivy-only (peerDeps `^19.0.0`); (2) never leave a packed `.tgz` inside `dist/angular-mydatepicker` when running `npm publish` — the dist folder has no `files` whitelist, so npm bundles it into the package (happened to 0.13.0). Pack release tarballs elsewhere or delete them before publishing.
- Demo site: `NODE_OPTIONS=--openssl-legacy-provider ng build --base-href /angular-mydatepicker/` builds the demo into `dist/angular-mydatepicker-example` (production is the default configuration); the site is served from the repo's `gh-pages` branch (GitHub Pages project page) — a linear chain of `Demo site: ...` deploy commits (each a child of the previous, so not an orphan branch). To redeploy: copy the build output onto `gh-pages` (the branch's existing `.nojekyll` stays), commit as `Demo site: Angular N build (X.Y.Z)` and push.

## Testing

- Specs live in `projects/angular-mydatepicker/src/lib/spec/`; discovery is automatic via the karma builder's `include` option (default `**/*.spec.ts` — `require.context` is no longer parsed). `src/test.ts` and `example/test.ts` only initialize the testing environment.
- The suite always runs whole; use `fit`/`fdescribe` to focus one spec (or `ng test --include=...` to restrict).
- Official migrations are evaluated and applied by hand each cycle. Lesson from 0.23.0: when sweeping a source-wide flag change across a major bump, include `spec/` — the `standalone: false` sweep initially missed the spec's test component and broke the specs that use it.
- Coverage is written to `test-output/angular-mydatepicker/` (`coverage-final.json` is what CI uploads).
- `npm run e2e` (Protractor) starts the demo server itself and needs Chrome.

## Library conventions

- Public API surface is `projects/angular-mydatepicker/src/public-api.ts` (ng-package entryFile) — new exports must be added there. ng-packagr enforces this strictly (NG3001): every class reachable from the public API — e.g. anything in the module's `declarations`/`exports` — must be exported from the entrypoint or the library build fails.
- Every `@ViewChild`/`@ViewChildren`/`@ContentChild` query carries an explicit `static` flag (house convention): `{static: true}` for plain elements, `{static: false}` for targets inside `*ngIf`/`*ngFor`.
- The published package declares `peerDependencies` on `@angular/core`, `@angular/common`, `@angular/forms` `^19.0.0` in `projects/angular-mydatepicker/package.json` — ng-packagr copies them into `dist`.
- One interface per file in `src/lib/interfaces/` (`my-*.interface.ts`); one enum per file in `src/lib/enums/`.
- All component styles live in a single shared stylesheet `src/lib/css/angular-mydatepicker.style.css` (referenced from `calendar.component.ts` styleUrls).
- Version is duplicated in root `package.json`, `projects/angular-mydatepicker/package.json`, and `CHANGELOG.md` (chronological, oldest first) — keep all three in sync.
- Root `tsconfig.json` maps `@npeersab/angular-mydatepicker` → `dist/angular-mydatepicker`; imports using that package name require a prior `build-lib`.

## Caveats

- `npm run lint-lib` reports 282 pre-existing problems on a fresh checkout (282 errors, 0 warnings): `prefer-const` 191, `@typescript-eslint/no-explicit-any` 63, core `no-prototype-builtins` 23, `@typescript-eslint/no-unused-vars` 4, `@typescript-eslint/no-array-constructor` 1. The library source has **zero** Angular-rule or template violations. 189 are auto-fixable with `--fix` but were left as-is (house: baseline churn is out of scope). Don't treat the baseline as clean — only new problems are actionable.
- CI runs on GitHub Actions (`.github/workflows/ci.yml`): Node 22, `npm install`, `npm run test-lib` (with `NODE_OPTIONS=--openssl-legacy-provider`), then coverage uploaded to codecov via `codecov/codecov-action`. Travis was removed.