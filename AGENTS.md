# AGENTS.md

Angular 8 workspace (CLI ~8.3.29, TypeScript ~3.4.5, ng-packagr 5, tslint + codelyzer). Three projects in `angular.json`:

- `AngularMyDatePicker` — the library (`projects/angular-mydatepicker`), published to npm as `@npeersab/angular-mydatepicker` (this repo is a fork of kekeh/angular-mydatepicker)
- `angular-mydatepicker-example` — demo app (default project, sources in `example/`)
- `angular-mydatepicker-example-e2e` — Protractor e2e (`e2e/`)

## Setup (verified on Node 22 / npm 10)

- `npm install` — plain install, no flags needed. No lockfile is committed (`package-lock.json` is gitignored).
- `tsickle ~0.36.0` in devDependencies is load-bearing even though nothing imports it directly: ng-packagr 5 requires it at runtime (for `annotateForClosureCompiler` in `tsconfig.lib.json`) without declaring it. Its peer range pins TypeScript to ~3.4.x — keep `typescript ~3.4.5` (Angular 8.2's compiler-cli accepts >=3.4 <3.6). Do not "clean up" either one without re-running `build-lib`.
- Prefix ng build/serve/test commands with `NODE_OPTIONS=--openssl-legacy-provider` — webpack 4's md4 hash fails on OpenSSL 3 (`ERR_OSSL_EVP_UNSUPPORTED`).
- With just the flag: `npm run test-lib` (73 specs), `npm run build-lib`, and the demo dev + `--prod` builds all pass.

## Commands

- `npm start` — serve demo app on :4200 (needs the OpenSSL flag). The demo imports the library **from source** (`example/app/app.module.ts` → `../../projects/angular-mydatepicker/src/public-api`), so no library build is needed for demo development.
- `npm run test-lib` — library unit tests (Karma + Jasmine, ChromeHeadless, single run; Chrome must be installed).
- `npm run lint-lib` — tslint over the library only; `*.spec.ts` is excluded.
- `npm run build-lib` — ng-packagr build into `dist/angular-mydatepicker`, then `scripts/copy-artifacts.js` copies LICENSE/CHANGELOG/README into it. `npm run build-all` additionally builds the demo app.
- There are no plain `test`/`lint` scripts — the `-lib` suffix is required. Bare `ng build`/`ng test` target the demo app, not the library; library commands need the `AngularMyDatePicker` positional argument (mind the casing).
- Publish flow: `npm run build-lib`, then `npm pack`/`npm publish` from `dist/angular-mydatepicker` (published name: `@npeersab/angular-mydatepicker`).
- Demo site: `NODE_OPTIONS=--openssl-legacy-provider ng build --prod --base-href /angular-mydatepicker/` builds the demo into `dist/angular-mydatepicker-example`; the site is served from the repo's orphan `gh-pages` branch (GitHub Pages project page). To redeploy: copy the build output (plus a `.nojekyll` file) onto `gh-pages` and push.

## Testing

- Specs live in `projects/angular-mydatepicker/src/lib/spec/`. `src/test.ts` picks up every `**/*.spec.ts` under the library src via `require.context` — the suite always runs whole; use `fit`/`fdescribe` to focus one spec.
- Coverage is written to `test-output/angular-mydatepicker/` (`coverage-final.json` is what CI uploads).
- `npm run e2e` (Protractor) starts the demo server itself and needs Chrome.

## Library conventions

- Public API surface is `projects/angular-mydatepicker/src/public-api.ts` (ng-package entryFile) — new exports must be added there.
- Angular 8 requires an explicit `static` flag on every `@ViewChild`/`@ViewChildren`/`@ContentChild` query. Existing queries use `{static: true}` (targets are plain elements, not inside structural directives); use `{static: false}` for query targets inside `*ngIf`/`*ngFor`.
- The published package declares `peerDependencies` on `@angular/core`, `@angular/common`, `@angular/forms` `^8.0.0` in `projects/angular-mydatepicker/package.json` — ng-packagr copies them into `dist`.
- One interface per file in `src/lib/interfaces/` (`my-*.interface.ts`); one enum per file in `src/lib/enums/`.
- All component styles live in a single shared stylesheet `src/lib/css/angular-mydatepicker.style.css` (referenced from `calendar.component.ts` styleUrls).
- Version is duplicated in root `package.json`, `projects/angular-mydatepicker/package.json`, and `CHANGELOG.md` (chronological, oldest first) — keep all three in sync.
- Root `tsconfig.json` maps `@npeersab/angular-mydatepicker` → `dist/angular-mydatepicker`; imports using that package name require a prior `build-lib`.

## Caveats

- `npm run lint-lib` reports ~108 pre-existing errors on a fresh checkout (formatting/`prefer-const`-class violations in `src/lib/`). Don't treat the baseline as clean — only new errors are actionable.
- CI runs on GitHub Actions (`.github/workflows/ci.yml`): Node 22, `npm install`, `npm run test-lib` (with `NODE_OPTIONS=--openssl-legacy-provider`), then coverage uploaded to codecov via `codecov/codecov-action`. Travis was removed (the repo was never activated there).