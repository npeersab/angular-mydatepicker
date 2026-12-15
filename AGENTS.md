# AGENTS.md

Angular 11 workspace (CLI ~11.2.19, TypeScript ~4.0.8, ng-packagr 11, tslint 6 + codelyzer 6). Three projects in `angular.json`:

- `AngularMyDatePicker` — the library (`projects/angular-mydatepicker`), published to npm as `@npeersab/angular-mydatepicker` (this repo is a fork of kekeh/angular-mydatepicker)
- `angular-mydatepicker-example` — demo app (default project, sources in `example/`)
- `angular-mydatepicker-example-e2e` — Protractor e2e (`e2e/`)

## Setup (verified on Node 22 / npm 10)

- `npm install` — plain install, no flags needed. No lockfile is committed (`package-lock.json` is gitignored).
- `tsickle` was removed in 0.13.0: ng-packagr doesn't need it (and `annotateForClosureCompiler` was dropped from `tsconfig.lib.json`). TypeScript is pinned to `~4.0.8` — Angular 11 dropped TypeScript 3.9 support (compiler-cli/build-angular require `>=4.0`); 4.0.x is valid across the whole 11.x peer line (11.0.x peers only allow `<4.1`, later 11.x allow `<4.2`). tslib is pinned to `^2.0.0` — required by `@angular/core` 10+ and ng-packagr 10/11. codelyzer must be 6.x: the 5.x peer ranges exclude Angular 10 and 11 (ERESOLVE on install).
- The library build uses the built-in `@angular-devkit/build-angular:ng-packagr` builder — the `@angular-devkit/build-ng-packagr` package was deleted in CLI 11 (migrated in 0.15.0; builder options unchanged). `tsconfig.lib.json` carries `declarationMap: true` (the official v11 library-build migration).
- `terser` is pinned to `5.51.4` via npm `overrides` (workaround introduced in 0.15.0): build-angular 0.1102 pins terser `5.5.1` exactly, and its `source-map ~0.7.2` dependency resolves to 0.7.3 — source-map 0.7.x's wasm `SourceMapConsumer` takes the *web* code path whenever a global `fetch` exists (Node 18+), which breaks ng-packagr 11's UMD minification with "You must provide the URL of lib/mappings.wasm...". terser ≥5.14 has no `source-map` dependency (pure-JS `@jridgewell/source-map`; 5.6–5.12 still declare `source-map ~0.7.2`). The v10 tree was unaffected (build-angular 0.1002 pinned terser 5.3.0 → source-map 0.6.1, also wasm-free). If the Angular toolchain is ever bumped, re-check this override.
- Prefix ng build/serve/test commands with `NODE_OPTIONS=--openssl-legacy-provider` — webpack 4's md4 hash fails on OpenSSL 3 (`ERR_OSSL_EVP_UNSUPPORTED`).
- Root `tsconfig.json` `target` is `es2015` and the `es5BrowserSupport` angular.json flag is gone (removed in 0.14.0 — the CLI 10 schema rejects it): the demo build uses differential loading (`main-es2015` + `main-es5`). The library build pins its own `target: es2015` in `tsconfig.lib.json`; ng-packagr 10/11 no longer emits `esm5`/`fesm5` (Angular Package Format v10 dropped them).
- With just the flag: `npm run test-lib` (73 specs), `npm run build-lib`, and the demo dev + `--prod` builds all pass.

## Commands

- `npm start` — serve demo app on :4200 (needs the OpenSSL flag). The demo imports the library **from source** (`example/app/app.module.ts` → `../../projects/angular-mydatepicker/src/public-api`), so no library build is needed for demo development.
- `npm run test-lib` — library unit tests (Karma + Jasmine, ChromeHeadless, single run; Chrome must be installed).
- `npm run lint-lib` — tslint over the library only; `*.spec.ts` is excluded.
- `npm run build-lib` — ng-packagr build into `dist/angular-mydatepicker`, then `scripts/copy-artifacts.js` copies LICENSE/CHANGELOG/README into it. `npm run build-all` additionally builds the demo app.
- There are no plain `test`/`lint` scripts — the `-lib` suffix is required. Bare `ng build`/`ng test` target the demo app, not the library; library commands need the `AngularMyDatePicker` positional argument (mind the casing).
- Publish flow: `npm run build-lib`, then `npm pack`/`npm publish` from `dist/angular-mydatepicker` (published name: `@npeersab/angular-mydatepicker`). Two traps: (1) `scripts/copy-artifacts.js` strips the `prepublishOnly` Ivy publish guard if ng-packagr injects one — the package is intentionally Ivy-only (peerDeps `^11.0.0`); (2) never leave a packed `.tgz` inside `dist/angular-mydatepicker` when running `npm publish` — the dist folder has no `files` whitelist, so npm bundles it into the package (happened to 0.13.0). Pack release tarballs elsewhere or delete them before publishing.
- Demo site: `NODE_OPTIONS=--openssl-legacy-provider ng build --prod --base-href /angular-mydatepicker/` builds the demo into `dist/angular-mydatepicker-example`; the site is served from the repo's orphan `gh-pages` branch (GitHub Pages project page). To redeploy: copy the build output (plus a `.nojekyll` file) onto `gh-pages` and push.

## Testing

- Specs live in `projects/angular-mydatepicker/src/lib/spec/`. `src/test.ts` picks up every `**/*.spec.ts` under the library src via `require.context` — the suite always runs whole; use `fit`/`fdescribe` to focus one spec.
- Coverage is written to `test-output/angular-mydatepicker/` (`coverage-final.json` is what CI uploads).
- `npm run e2e` (Protractor) starts the demo server itself and needs Chrome.

## Library conventions

- Public API surface is `projects/angular-mydatepicker/src/public-api.ts` (ng-package entryFile) — new exports must be added there. ng-packagr enforces this strictly (NG3001): every class reachable from the public API — e.g. anything in the module's `declarations`/`exports` — must be exported from the entrypoint or the library build fails.
- Angular 8 requires an explicit `static` flag on every `@ViewChild`/`@ViewChildren`/`@ContentChild` query. Existing queries use `{static: true}` (targets are plain elements, not inside structural directives); use `{static: false}` for query targets inside `*ngIf`/`*ngFor`.
- The published package declares `peerDependencies` on `@angular/core`, `@angular/common`, `@angular/forms` `^11.0.0` in `projects/angular-mydatepicker/package.json` — ng-packagr copies them into `dist`.
- One interface per file in `src/lib/interfaces/` (`my-*.interface.ts`); one enum per file in `src/lib/enums/`.
- All component styles live in a single shared stylesheet `src/lib/css/angular-mydatepicker.style.css` (referenced from `calendar.component.ts` styleUrls).
- Version is duplicated in root `package.json`, `projects/angular-mydatepicker/package.json`, and `CHANGELOG.md` (chronological, oldest first) — keep all three in sync.
- Root `tsconfig.json` maps `@npeersab/angular-mydatepicker` → `dist/angular-mydatepicker`; imports using that package name require a prior `build-lib`.

## Caveats

- `npm run lint-lib` reports ~92 pre-existing errors on a fresh checkout (tslint 6.1 `recommended` baseline; formatting/`prefer-const`-class violations in `src/lib/`). Don't treat the baseline as clean — only new errors are actionable.
- CI runs on GitHub Actions (`.github/workflows/ci.yml`): Node 22, `npm install`, `npm run test-lib` (with `NODE_OPTIONS=--openssl-legacy-provider`), then coverage uploaded to codecov via `codecov/codecov-action`. Travis was removed (the repo was never activated there).