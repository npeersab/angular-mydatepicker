# AGENTS.md

Angular 13 workspace (CLI ~13.3.11, TypeScript ~4.4.4, ng-packagr 13, eslint 8 + @angular-eslint 13). Three projects in `angular.json`:

- `AngularMyDatePicker` — the library (`projects/angular-mydatepicker`), published to npm as `@npeersab/angular-mydatepicker` (this repo is a fork of kekeh/angular-mydatepicker)
- `angular-mydatepicker-example` — demo app (default project, sources in `example/`)
- `angular-mydatepicker-example-e2e` — Protractor e2e (`e2e/`)

## Setup (verified on Node 22 / npm 10)

- `npm install` — plain install, no flags needed. No lockfile is committed (`package-lock.json` is gitignored).
- `tsickle` was removed in 0.13.0: ng-packagr doesn't need it (and `annotateForClosureCompiler` was dropped from `tsconfig.lib.json`). TypeScript is pinned to `~4.4.4` — the range every v13 build tool peers (`>=4.4.3 <4.7`: compiler-cli `>=4.4.2 <4.7`, build-angular 13 `>=4.4.3 <4.7`, ng-packagr 13 `>=4.4.0 <4.7`); a one-minor step from v12's 4.3.5, same pattern as 4.2.4→4.3.5. tslib is pinned to `^2.3.0` — `@angular/core` 13 dropped its tslib peer dependency, and the range now comes from ng-packagr 13 (it injects `dependencies.tslib: ^2.3.0` into the published package). zone.js is pinned to `~0.11.4` — now an *exact* peer of `@angular/core` 13 (unchanged from v12); the `zone.js/dist/*` entry points use the 0.11 paths (`zone.js`, `zone.js/testing`, `zone.js/plugins/zone-error`) per the official v12 migration.
- **Lint is eslint + @angular-eslint (migrated from tslint + codelyzer in 0.17.0).** `tslint`/`codelyzer` are gone: codelyzer's last release (6.0.2) peers `@angular/core <13` (ERESOLVE against Angular 13) and build-angular 13 removed the `tslint` builder. The stack is `eslint` ~8.57.1 (latest 8.x — 9/10 fail @angular-eslint's `^7||^8` peer), `@typescript-eslint/{parser,eslint-plugin}` ~5.62.0, and `@angular-eslint/{builder,eslint-plugin,eslint-plugin-template,template-parser}` ~13.5.0. Config lives in a single root `.eslintrc.json` (the three `tslint.json` files are deleted); it extends `plugin:@angular-eslint/recommended` + `plugin:@typescript-eslint/recommended` for `*.ts` and `plugin:@angular-eslint/template/recommended` for `*.html`. The 10 codelyzer Angular rules map to `@angular-eslint/*` equivalents via `recommended` (e.g. `use-input-property-decorator` → `no-inputs-metadata-property`, `use-output-property-decorator` → `no-outputs-metadata-property`, `use-host-property-decorator` → `no-host-metadata-property`, `use-life-cycle-interface` → `use-lifecycle-interface`, the last promoted to `error` for parity).
- The library build uses the built-in `@angular-devkit/build-angular:ng-packagr` builder — the `@angular-devkit/build-ng-packagr` package was deleted in CLI 11 (migrated in 0.15.0; builder options unchanged). `tsconfig.lib.json` carries `declarationMap: true` (the official v11 library-build migration) and no longer sets `emitDecoratorMetadata` (the official v12 migration — Ivy doesn't need it); ng-packagr 13 accepts all its `angularCompilerOptions` unchanged.
- Prefix ng build/serve/test commands with `NODE_OPTIONS=--openssl-legacy-provider` — still required on Node 17+ (OpenSSL 3): webpack 5 kept md4 as the default hash function through the whole 5.x line (even the latest 5.x still defaults to it; xxhash64 only arrives in webpack 6), and build-angular 13 pins webpack 5.76.1. Angular 13 officially supports Node ≤16; this repo runs Node 22, so the flag stays (same workaround as the webpack 4 era through 0.15.0). Overriding webpack's version does not help — no webpack 5.x changes the md4 default.
- Root `tsconfig.json` `target` is `es2015` and the `es5BrowserSupport` angular.json flag is gone (removed in 0.14.0 — the CLI 10 schema rejects it). Angular 13 removed differential loading, so the demo build emits a single es2015 bundle (no `main-es5` fallback as in v12). The library build pins its own `target: es2015` in `tsconfig.lib.json`; ng-packagr 10+ no longer emits `esm5`/`fesm5` (Angular Package Format v10 dropped them).
- The demo build adopts the v12 production-by-default shape: `defaultConfiguration: "production"` on the build target (plain `ng build` is a production build), a `development` configuration pinning the old dev defaults (the v12 builder defaults flipped to production-like values), and `defaultConfiguration: "development"` on serve. `--prod` is deprecated in v12 — use `--configuration production` (or nothing, since production is the default).
- With just the flag: `npm run test-lib` (73 specs), `npm run build-lib`, `npm run lint-lib`, and the demo build all pass.

## Commands

- `npm start` — serve demo app on :4200 (needs the OpenSSL flag; serves the `development` configuration by default). The demo imports the library **from source** (`example/app/app.module.ts` → `../../projects/angular-mydatepicker/src/public-api`), so no library build is needed for demo development.
- `npm run test-lib` — library unit tests (Karma + Jasmine, ChromeHeadless, single run; Chrome must be installed).
- `npm run lint-lib` — eslint over the library only (`ng lint AngularMyDatePicker`, via `@angular-eslint/builder:lint`); lints `projects/angular-mydatepicker/src/**/*.ts` + `**/*.html`.
- `npm run build-lib` — ng-packagr build into `dist/angular-mydatepicker`, then `scripts/copy-artifacts.js` copies LICENSE/CHANGELOG/README into it. `npm run build-all` additionally builds the demo app.
- There are no plain `test`/`lint` scripts — the `-lib` suffix is required. Bare `ng build`/`ng test` target the demo app, not the library; library commands need the `AngularMyDatePicker` positional argument (mind the casing).
- Publish flow: `npm run build-lib`, then `npm pack`/`npm publish` from `dist/angular-mydatepicker` (published name: `@npeersab/angular-mydatepicker`). Two traps: (1) `scripts/copy-artifacts.js` strips the `prepublishOnly` Ivy publish guard if ng-packagr injects one — the package is intentionally Ivy-only (peerDeps `^13.0.0`); (2) never leave a packed `.tgz` inside `dist/angular-mydatepicker` when running `npm publish` — the dist folder has no `files` whitelist, so npm bundles it into the package (happened to 0.13.0). Pack release tarballs elsewhere or delete them before publishing.
- Demo site: `NODE_OPTIONS=--openssl-legacy-provider ng build --base-href /angular-mydatepicker/` builds the demo into `dist/angular-mydatepicker-example` (production is the default configuration; `--prod` is deprecated); the site is served from the repo's orphan `gh-pages` branch (GitHub Pages project page). To redeploy: copy the build output (plus a `.nojekyll` file) onto `gh-pages` and push.

## Testing

- Specs live in `projects/angular-mydatepicker/src/lib/spec/`. `src/test.ts` picks up every `**/*.spec.ts` under the library src via `require.context` — the suite always runs whole; use `fit`/`fdescribe` to focus one spec.
- Coverage is written to `test-output/angular-mydatepicker/` (`coverage-final.json` is what CI uploads).
- `npm run e2e` (Protractor) starts the demo server itself and needs Chrome.

## Library conventions

- Public API surface is `projects/angular-mydatepicker/src/public-api.ts` (ng-package entryFile) — new exports must be added there. ng-packagr enforces this strictly (NG3001): every class reachable from the public API — e.g. anything in the module's `declarations`/`exports` — must be exported from the entrypoint or the library build fails.
- Angular 8 requires an explicit `static` flag on every `@ViewChild`/`@ViewChildren`/`@ContentChild` query. Existing queries use `{static: true}` (targets are plain elements, not inside structural directives); use `{static: false}` for query targets inside `*ngIf`/`*ngFor`.
- The published package declares `peerDependencies` on `@angular/core`, `@angular/common`, `@angular/forms` `^13.0.0` in `projects/angular-mydatepicker/package.json` — ng-packagr copies them into `dist`.
- One interface per file in `src/lib/interfaces/` (`my-*.interface.ts`); one enum per file in `src/lib/enums/`.
- All component styles live in a single shared stylesheet `src/lib/css/angular-mydatepicker.style.css` (referenced from `calendar.component.ts` styleUrls).
- Version is duplicated in root `package.json`, `projects/angular-mydatepicker/package.json`, and `CHANGELOG.md` (chronological, oldest first) — keep all three in sync.
- Root `tsconfig.json` maps `@npeersab/angular-mydatepicker` → `dist/angular-mydatepicker`; imports using that package name require a prior `build-lib`.

## Caveats

- `npm run lint-lib` reports ~294 pre-existing problems on a fresh checkout (226 errors, 68 warnings) — the eslint baseline from `plugin:@angular-eslint/recommended` + `plugin:@typescript-eslint/recommended` (mostly `prefer-const` ~191, `@typescript-eslint/no-explicit-any` ~64 warnings, `no-inferrable-types` ~30). The library source has **zero** Angular-rule or template violations (all 10 codelyzer-successor rules pass). ~220 are auto-fixable with `--fix` but were left as-is to keep the 0.17.0 migration package.json-only. Don't treat the baseline as clean — only new problems are actionable.
- CI runs on GitHub Actions (`.github/workflows/ci.yml`): Node 22, `npm install`, `npm run test-lib` (with `NODE_OPTIONS=--openssl-legacy-provider`), then coverage uploaded to codecov via `codecov/codecov-action`. Travis was removed (the repo was never activated there).