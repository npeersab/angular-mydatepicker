# AGENTS.md

Angular 12 workspace (CLI ~12.2.18, TypeScript ~4.2.4, ng-packagr 12, tslint 6 + codelyzer 6). Three projects in `angular.json`:

- `AngularMyDatePicker` — the library (`projects/angular-mydatepicker`), published to npm as `@npeersab/angular-mydatepicker` (this repo is a fork of kekeh/angular-mydatepicker)
- `angular-mydatepicker-example` — demo app (default project, sources in `example/`)
- `angular-mydatepicker-example-e2e` — Protractor e2e (`e2e/`)

## Setup (verified on Node 22 / npm 10)

- `npm install` — plain install, no flags needed. No lockfile is committed (`package-lock.json` is gitignored).
- `tsickle` was removed in 0.13.0: ng-packagr doesn't need it (and `annotateForClosureCompiler` was dropped from `tsconfig.lib.json`). TypeScript is pinned to `~4.3.5` — the official Angular 12 workspace default; it satisfies every v12 peer range (compiler-cli `>=4.2.3 <4.4`; build-angular 12.2 and ng-packagr 12 `~4.2.3 || ~4.3.2`, where `~4.3.2` means `>=4.3.2 <4.4.0` so 4.3.5 is included). tslib is pinned to `^2.2.0` — required by `@angular/core` 12.2 (ng-packagr injects this range into the published `dependencies.tslib`). zone.js is pinned to `~0.11.4` — a strict peer of `@angular/core` 12.2; the `zone.js/dist/*` entry points were rewritten to the 0.11 paths (`zone.js`, `zone.js/testing`, `zone.js/plugins/zone-error`) per the official v12 migration. codelyzer must be 6.x: the 5.x peer ranges exclude Angular 10+ (ERESOLVE on install); 6.0.2's peer ranges allow 12.x (its nested `@angular/core@9` devDeps are an expected dev-only quirk).
- The library build uses the built-in `@angular-devkit/build-angular:ng-packagr` builder — the `@angular-devkit/build-ng-packagr` package was deleted in CLI 11 (migrated in 0.15.0; builder options unchanged). `tsconfig.lib.json` carries `declarationMap: true` (the official v11 library-build migration) and no longer sets `emitDecoratorMetadata` (the official v12 migration — Ivy doesn't need it).
- Prefix ng build/serve/test commands with `NODE_OPTIONS=--openssl-legacy-provider` — still required on Node 17+ (OpenSSL 3): webpack 5 kept md4 as the default hash function through the whole 5.x line (even the latest 5.x still defaults to it; xxhash64 only arrives in webpack 6), and build-angular 12.2 pins webpack 5.50.0. Angular 12 officially supports Node ≤16; this repo runs Node 22, so the flag stays (same workaround as the webpack 4 era through 0.15.0). Overriding webpack's version does not help — no webpack 5.x changes the md4 default.
- build-angular dropped the `0.11xx` versioning scheme in v12 — it's now framework-aligned (`~12.2.18`; `0.1202.x` never existed). The `overrides.terser` pin (0.15.0 workaround for build-angular 0.1102's terser 5.5.1 + source-map 0.7.x wasm bug) was removed in 0.16.0: build-angular 12 ships terser 5.14.2 (no `source-map` dep) and ng-packagr 12 has no terser dependency at all.
- Root `tsconfig.json` `target` is `es2015` and the `es5BrowserSupport` angular.json flag is gone (removed in 0.14.0 — the CLI 10 schema rejects it): the demo build uses differential loading (`main-es2015` + `main-es5`; removed in v13). The library build pins its own `target: es2015` in `tsconfig.lib.json`; ng-packagr 10+ no longer emits `esm5`/`fesm5` (Angular Package Format v10 dropped them).
- The demo build adopts the v12 production-by-default shape: `defaultConfiguration: "production"` on the build target (plain `ng build` is a production build), a `development` configuration pinning the old dev defaults (the v12 builder defaults flipped to production-like values), and `defaultConfiguration: "development"` on serve. `--prod` is deprecated in v12 — use `--configuration production` (or nothing, since production is the default).
- With just the flag: `npm run test-lib` (73 specs), `npm run build-lib`, and the demo build all pass.

## Commands

- `npm start` — serve demo app on :4200 (needs the OpenSSL flag; serves the `development` configuration by default). The demo imports the library **from source** (`example/app/app.module.ts` → `../../projects/angular-mydatepicker/src/public-api`), so no library build is needed for demo development.
- `npm run test-lib` — library unit tests (Karma + Jasmine, ChromeHeadless, single run; Chrome must be installed).
- `npm run lint-lib` — tslint over the library only; `*.spec.ts` is excluded.
- `npm run build-lib` — ng-packagr build into `dist/angular-mydatepicker`, then `scripts/copy-artifacts.js` copies LICENSE/CHANGELOG/README into it. `npm run build-all` additionally builds the demo app.
- There are no plain `test`/`lint` scripts — the `-lib` suffix is required. Bare `ng build`/`ng test` target the demo app, not the library; library commands need the `AngularMyDatePicker` positional argument (mind the casing).
- Publish flow: `npm run build-lib`, then `npm pack`/`npm publish` from `dist/angular-mydatepicker` (published name: `@npeersab/angular-mydatepicker`). Two traps: (1) `scripts/copy-artifacts.js` strips the `prepublishOnly` Ivy publish guard if ng-packagr injects one — the package is intentionally Ivy-only (peerDeps `^12.0.0`); (2) never leave a packed `.tgz` inside `dist/angular-mydatepicker` when running `npm publish` — the dist folder has no `files` whitelist, so npm bundles it into the package (happened to 0.13.0). Pack release tarballs elsewhere or delete them before publishing.
- Demo site: `NODE_OPTIONS=--openssl-legacy-provider ng build --base-href /angular-mydatepicker/` builds the demo into `dist/angular-mydatepicker-example` (production is the default configuration in v12; `--prod` is deprecated); the site is served from the repo's orphan `gh-pages` branch (GitHub Pages project page). To redeploy: copy the build output (plus a `.nojekyll` file) onto `gh-pages` and push.

## Testing

- Specs live in `projects/angular-mydatepicker/src/lib/spec/`. `src/test.ts` picks up every `**/*.spec.ts` under the library src via `require.context` — the suite always runs whole; use `fit`/`fdescribe` to focus one spec.
- Coverage is written to `test-output/angular-mydatepicker/` (`coverage-final.json` is what CI uploads).
- `npm run e2e` (Protractor) starts the demo server itself and needs Chrome.

## Library conventions

- Public API surface is `projects/angular-mydatepicker/src/public-api.ts` (ng-package entryFile) — new exports must be added there. ng-packagr enforces this strictly (NG3001): every class reachable from the public API — e.g. anything in the module's `declarations`/`exports` — must be exported from the entrypoint or the library build fails.
- Angular 8 requires an explicit `static` flag on every `@ViewChild`/`@ViewChildren`/`@ContentChild` query. Existing queries use `{static: true}` (targets are plain elements, not inside structural directives); use `{static: false}` for query targets inside `*ngIf`/`*ngFor`.
- The published package declares `peerDependencies` on `@angular/core`, `@angular/common`, `@angular/forms` `^12.0.0` in `projects/angular-mydatepicker/package.json` — ng-packagr copies them into `dist`.
- One interface per file in `src/lib/interfaces/` (`my-*.interface.ts`); one enum per file in `src/lib/enums/`.
- All component styles live in a single shared stylesheet `src/lib/css/angular-mydatepicker.style.css` (referenced from `calendar.component.ts` styleUrls).
- Version is duplicated in root `package.json`, `projects/angular-mydatepicker/package.json`, and `CHANGELOG.md` (chronological, oldest first) — keep all three in sync.
- Root `tsconfig.json` maps `@npeersab/angular-mydatepicker` → `dist/angular-mydatepicker`; imports using that package name require a prior `build-lib`.

## Caveats

- `npm run lint-lib` reports ~92 pre-existing errors on a fresh checkout (tslint 6.1 `recommended` baseline; formatting/`prefer-const`-class violations in `src/lib/`). Don't treat the baseline as clean — only new errors are actionable.
- CI runs on GitHub Actions (`.github/workflows/ci.yml`): Node 22, `npm install`, `npm run test-lib` (with `NODE_OPTIONS=--openssl-legacy-provider`), then coverage uploaded to codecov via `codecov/codecov-action`. Travis was removed (the repo was never activated there).