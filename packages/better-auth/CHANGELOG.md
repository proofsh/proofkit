# @proofkit/better-auth

## 0.5.0

### Minor Changes

- 418fa54: Upgrade chalk to v6 and commander/@commander-js/extra-typings to v15. Adds `engines.node` `^22.12.0 || ^24.0.0 || ^26.0.0` (commander 15 requires Node >=22.12, chalk 6 requires Node >=22); Node 20 is no longer supported.

### Patch Changes

- 47f7022: Build with Vite 8 / tsdown 0.23. Fix published `.d.ts` imports: typegen and better-auth no longer reference workspace paths (`../../fmdapi/src.js`), webviewer adapter types import `@proofkit/fmdapi/adapters/core` instead of a dist path. Exports unchanged.
  
  Compiled JS now targets Vite's `baseline-widely-available` browsers (Chrome 111, Edge 111, Firefox 114, Safari 16.4) instead of ES2020, so output may use native class fields, `??=` and similar syntax. If you ship `@proofkit/fmdapi` or `@proofkit/webviewer` to older browsers or WebViews without transpiling dependencies, configure your bundler to transpile them.
- 6b103ee: Update intent skills packaging for @tanstack/intent 0.5. Removed the `intent` bin shim (`bin/intent.js`): it imported `@tanstack/intent/intent-library`, which 0.5 removed, so it crashed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Intent 0.5 discovers skills via the `tanstack-intent` keyword, so no bin is needed. Use `npx @tanstack/intent@latest list` / `install` instead of the package's `intent` bin. Skill code examples now pass `intent validate` type checks.
- Updated dependencies [47f7022]
- Updated dependencies [117bcab]
- Updated dependencies [9cf66b1]
- Updated dependencies [5eff065]
- Updated dependencies [9cf66b1]
- Updated dependencies [9cf66b1]
- Updated dependencies [6b103ee]
  - @proofkit/fmodata@0.3.0

## 0.4.4

### Patch Changes

- cb489a0: Upgrade Better Auth to 1.7.7 or later to include upstream security fixes.
- fe7191a: Clean up dependencies that triggered `pnpm audit` advisories for consumers.
  - `@proofkit/fmodata`: require `amazon-cognito-identity-js` ^6.3.22, which depends on patched `js-cookie` ^3.0.7 instead of 2.2.1.
  - `@proofkit/better-auth`: move build-only tooling (`vite`, `@tanstack/vite-config`) to `devDependencies` so consumers no longer install `vite-plugin-dts`, `@microsoft/api-extractor`, and their vulnerable transitive dependencies. Bump runtime CLI dependencies (`c12`, `chalk`, `commander`, `fs-extra`) to their latest patched releases.

- Updated dependencies [fe7191a]
  - @proofkit/fmodata@0.2.1

## 0.4.3

### Patch Changes

- Updated dependencies [368778e]
  - @proofkit/fmodata@0.2.0

## 0.4.2

### Patch Changes

- 788446b: fix: update Better Auth dependencies
- 69fcc55: Move skill package metadata under the Intent metadata frontmatter key.
- Updated dependencies [69fcc55]
  - @proofkit/fmodata@0.1.2

## 0.4.1

### Patch Changes

- Updated dependencies [b62a73c]
  - @proofkit/fmodata@0.1.1

## 0.4.0

### Minor Changes

- 69fd3fb: **BREAKING:** Use an fmodata `Database` instance instead of a raw OData config. Config now requires `database` (a fmodata `Database`) instead of `odata: { serverUrl, auth, database }`. Enables fetch overrides via `FMServerConnection`'s `fetchClientOptions`. Adapter and migration types are also made resilient to upstream Better Auth changes.
- 2cddedf: Upgrade Better Auth peer to 1.5.x (`createAdapter` → `createAdapterFactory`, removed `getAdapter`).

### Patch Changes

- Updated dependencies
  - @proofkit/fmodata@0.1.0

## 0.4.0-beta.18

### Patch Changes

- Updated dependencies [ee4c951]
  - @proofkit/fmodata@0.1.0-beta.42

## 0.4.0-beta.17

### Patch Changes

- 7c7f70a: swap docs domain to proofkit.proof.sh
- Updated dependencies [e229b35]
  - @proofkit/fmodata@0.1.0-beta.41

## 0.4.0-beta.16

### Patch Changes

- Updated dependencies [638f432]
  - @proofkit/fmodata@0.1.0-beta.40

## 0.4.0-beta.15

### Patch Changes

- Updated dependencies [2f0f8f3]
- Updated dependencies [3d8cd82]
- Updated dependencies [7906ee8]
- Updated dependencies [c0ab6fd]
- Updated dependencies [ac7c9f4]
  - @proofkit/fmodata@0.1.0-beta.39

## 0.4.0-beta.14

### Patch Changes

- Updated dependencies [b075656]
  - @proofkit/fmodata@0.1.0-beta.38

## 0.4.0-beta.13

### Patch Changes

- Updated dependencies [e6889d0]
  - @proofkit/fmodata@0.1.0-beta.37

## 0.4.0-beta.12

### Patch Changes

- Updated dependencies [e0a9443]
  - @proofkit/fmodata@0.1.0-beta.36

## 0.4.0-beta.11

### Patch Changes

- Updated dependencies [b73b0d7]
  - @proofkit/fmodata@0.1.0-beta.35

## 0.4.0-beta.10

### Patch Changes

- Updated dependencies [ce73357]
  - @proofkit/fmodata@0.1.0-beta.34

## 0.4.0-beta.9

### Patch Changes

- Updated dependencies [5544f68]
- Updated dependencies [f3980b1]
  - @proofkit/fmodata@0.1.0-beta.33

## 0.4.0-beta.8

### Patch Changes

- Updated dependencies [78a9f70]
- Updated dependencies [de21bbe]
- Updated dependencies [1acca57]
  - @proofkit/fmodata@0.1.0-beta.32

## 0.4.0-beta.7

### Minor Changes

- 2cddedf: Fix `getMetadata()` key lookup when FileMaker Server returns the database name without `.fmp12` extension. Upgrade better-auth to 1.5.x (`createAdapter` → `createAdapterFactory`, removed `getAdapter`).

### Patch Changes

- Updated dependencies [2cddedf]
- Updated dependencies [c5efdbd]
  - @proofkit/fmodata@0.1.0-beta.31

## 0.4.0-beta.6

### Patch Changes

- Updated dependencies
  - @proofkit/fmodata@0.1.0-beta.29

## 0.4.0-beta.5

### Patch Changes

- Updated dependencies [6c6b569]
  - @proofkit/fmodata@0.1.0-beta.28

## 0.4.0-beta.4

### Patch Changes

- Updated dependencies [840c7c1]
  - @proofkit/fmodata@0.1.0-beta.27

## 0.4.0-beta.3

### Patch Changes

- Updated dependencies [553d386]
  - @proofkit/fmodata@0.1.0-beta.26

## 0.4.0-beta.2

### Minor Changes

- 69fd3fb: BREAKING(@proofkit/better-auth): Use fmodata Database object instead of raw OData config.
  Config now requires `database` (fmodata Database instance) instead of
  `odata: { serverUrl, auth, database }`.
  Enables fetch override via FMServerConnection's fetchClientOptions.

### Patch Changes

- Updated dependencies [69fd3fb]
  - @proofkit/fmodata@0.1.0-beta.25

## 0.3.1-beta.1

### Patch Changes

- 2858f6a: Fix TypeScript build errors by making adapter/migration types resilient to upstream Better Auth changes.

## 0.3.1-beta.0

### Patch Changes

- 863e1e8: Update tooling to Biome

## 0.3.0

### Minor Changes

- 10f3fc4: Change underlying fetch implementation

## 0.2.4

### Patch Changes

- Auto load env vars in migrate CLI

## 0.2.3

### Patch Changes

- update types

## 0.2.2

### Patch Changes

- update migration field types

## 0.2.1

### Patch Changes

- Add debug logging
- Fix date parsing in odata filter query

## 0.2.0

### Minor Changes

- Make raw odata requests

## 0.2.0-beta.0

### Minor Changes

- Make raw odata requests
