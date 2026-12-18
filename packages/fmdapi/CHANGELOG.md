# @proofkit/fmdapi

## 5.3.0

### Minor Changes

- 47f7022: Build with Vite 8 / tsdown 0.23. Fix published `.d.ts` imports: typegen and better-auth no longer reference workspace paths (`../../fmdapi/src.js`), webviewer adapter types import `@proofkit/fmdapi/adapters/core` instead of a dist path. Exports unchanged.
  
  Compiled JS now targets Vite's `baseline-widely-available` browsers (Chrome 111, Edge 111, Firefox 114, Safari 16.4) instead of ES2020, so output may use native class fields, `??=` and similar syntax. If you ship `@proofkit/fmdapi` or `@proofkit/webviewer` to older browsers or WebViews without transpiling dependencies, configure your bundler to transpile them.

### Patch Changes

- 6b103ee: Update intent skills packaging for @tanstack/intent 0.5. Removed the `intent` bin shim (`bin/intent.js`): it imported `@tanstack/intent/intent-library`, which 0.5 removed, so it crashed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Intent 0.5 discovers skills via the `tanstack-intent` keyword, so no bin is needed. Use `npx @tanstack/intent@latest list` / `install` instead of the package's `intent` bin. Skill code examples now pass `intent validate` type checks.
- 094fb1b: Move build-only tooling (`@tanstack/vite-config`, `vite`) out of runtime `dependencies` so installs no longer pull in `vite-plugin-dts`, `api-extractor`, and an extra copy of TypeScript. `@proofkit/fmdapi` also drops unused `chalk`, `commander`, and `ts-morph` dependencies and moves `dotenv` to dev-only.

## 5.2.2

### Patch Changes

- d1d765f: Require `@upstash/redis` >= 1.41.1 (optional peer dependency) for the Upstash token store, addressing security advisories GHSA-47w4-pcfr-c689 and GHSA-4mjg-j935-75w4.

## 5.2.1

### Patch Changes

- 69fcc55: Update WebViewerAdapter and FM MCP typegen guidance to use the renamed `PK_execute_data_api` FileMaker script.
- 69fcc55: Move skill package metadata under the Intent metadata frontmatter key.

## 5.2.0

### Minor Changes

- 8283691: Add default WebViewerAdapter batching with per-request `batch: true`/`batch: false` controls and a maximum batch size of 20.
  `batch: false` now disables request coalescing while still sending single-request batch payloads, falling back to the older direct request path only after an installed FileMaker add-on script reports that batching is unsupported.
  `listAll` and `findAll` now page through bounded `read` requests in the adapter, batching follow-up pages when enabled, and older FileMaker add-on scripts fall back to unbatched requests with a warning that links to batching docs.
  Docs include tuning guidance for benchmarking batch size, page size, payload size, script execution path, and ProofKit add-on version requirements against real FileMaker layouts and found sets.

## 5.1.2

### Patch Changes

- cfa4f59: Handle ProofKit Plugin authorization and clarify FM MCP authorization prompts.

## 5.1.1

### Patch Changes

- b62a73c: Restrict Node engines to 22, 24, or 26.

## 5.1.0

### Minor Changes

- b73b0d7: Rebrand FM HTTP → FM MCP across the stack to reflect the FileMaker MCP server branding. The adapter, config fields, and all references now use `fm-mcp` / `FmMcp`. Adds FM MCP adapter support for type generation, including local FM MCP metadata fetch flow, env name handling, and improved adapter error parsing.

### Patch Changes

- f3980b1: Update agent skill content: add warnings to prevent manually adding fields or inventing entity IDs in generated schema files. Initial Codex skills for fmdapi client workflows.
- 78cbab1: Improve type-safety of `removeFMTableNames`.

## 5.1.0-beta.5

### Patch Changes

- 7c7f70a: swap docs domain to proofkit.proof.sh

## 5.1.0-beta.4

### Patch Changes

- e6889d0: Update skill content

## 5.1.0-beta.3

### Minor Changes

- b73b0d7: Rebrand FM HTTP → FM MCP across the stack. The adapter, config fields, and all references now use `fm-mcp` / `FmMcp` naming to reflect the FileMaker MCP server branding.

### Patch Changes

- b73b0d7: - cli: Revamp the Web Viewer Vite template and harden `proofkit init` (ignore hidden files, improve non-interactive prompts, stop generating Cursor rules).
  - cli: Install typegen skills locally when scaffolding projects.
  - typegen: Add optional `fmMcp` config for using an FM MCP proxy during metadata fetching.
  - fmdapi/fmodata/webviewer: Add initial Codex skills for client and integration workflows.

## 5.1.0-beta.2

### Minor Changes

- 1d4b69d: Add FM HTTP adapter support for type generation, including local FM HTTP metadata fetch flow, env name handling, and improved adapter error parsing.

### Patch Changes

- 5544f68: - cli: Revamp the Web Viewer Vite template and harden `proofkit init` (ignore hidden files, improve non-interactive prompts, stop generating Cursor rules).
  - cli: Install typegen skills locally when scaffolding projects.
  - typegen: Add optional `fmHttp` config for using an FM HTTP proxy during metadata fetching.
  - fmdapi/fmodata/webviewer: Add initial Codex skills for client and integration workflows.
- f3980b1: Add warnings to agent skills to prevent manually adding fields or inventing entity IDs in generated schema files; deduplicate common mistakes across skills with cross-refs to typegen-setup

## 5.0.3-beta.1

### Patch Changes

- 863e1e8: Update tooling to Biome

## 5.0.3-beta.0

### Patch Changes

- 78cbab1: Update removeFMTableNames function for proper type-safety

## 5.0.2

### Patch Changes

- a29ca94: Update executeScript method to infer layout name from client

## 5.0.1

### Patch Changes

- 2ff4cd1: Update how portal validation should be passed to the fmdapi client.
  To update, simply re-run the `npx @proofkit/typegen@latest` command and your files will be updated to the correct syntax. If you still see errors, try with the "--reset-overrides" flag to also re-create your overrides files.

## 5.0.0

### Major Changes

- 16fb8bd: Require layout to be passed when initializing client
- 16fb8bd: Use StandardSchemaV1 for validation and transforming data. No longer have to pass types directly when initializing the client
- 16fb8bd: Rename to @proofkit/fmdapi

## 5.0.0-beta.0

### Major Changes

- c01bed2: Require layout to be passed when initializing client
- c01bed2: Use StandardSchemaV1 for validation and transforming data. No longer have to pass types directly when initializing the client
- c01bed2: Rename to @proofkit/fmdapi

## 5.0.0

- Renamed package to `@proofkit/fmdapi`

# @proofgeist/fmdapi

## 4.3.2

### Patch Changes

- 570610f: fix: zod validators weren't running for find requests unless "ignoreEmptyResult" was true

## 4.3.1

### Patch Changes

- dfbdcd2: Expose the getToken method for the fetch adapter

## 4.3.0

### Minor Changes

- e806a30: New method for uploading container data

## 4.2.2

### Patch Changes

- 79547a1: [fix] Removed the redundant setToken call at the end of getToken method

## 4.2.1

### Patch Changes

- update maybeFindFirst to include ignore empty result by default

## 4.2.0

### Minor Changes

- new method: maybeFindFirst. Will return the first record if it exists, or null without erroring

## 4.1.5

### Patch Changes

- fix broken directory link

## 4.1.4

### Patch Changes

- Fix sorting query in base fetch adapter

## 4.1.3

### Patch Changes

- 3ec78d9: Fix `refreshToken` value in the FetchAdapter

## 4.1.2

### Patch Changes

- Added console warning when not using pagination params and not all data is returned

## 4.1.1

### Patch Changes

- Allow array of config to support multiple servers in a single config file
- f5751fb: add new option to clean out old files prior to running codegen, so removed schemas don't remain in your codebase

## 4.1.0

### Minor Changes

- ca692ee: Rewrote codegen command to use ts-morph instead of typescript. This allows for the script to be run directly from npm, and increses maintainability.
  Update tests to vitest

## 4.0.2

### Patch Changes

- fix omit type for queries

## 4.0.1

### Patch Changes

- eaba131: Fix type import for config file in codegen
- acd66f2: codegen: allow schema names that end with numbers

## 4.0.0

### Major Changes

- b6eb3dc: Extendable Adapters

### Patch Changes

- b6eb3dc: Add `layout` property to client return. Use for reference or as a helper to custom method which do not automatically recieve the layout property
- 76f46c9: Support webviewer import in codegen
- b6eb3dc: Remove `baseUrl` from client return

## 3.5.0

### Minor Changes

- f7777c1: Support for write operations in FileMaker 2024
- 514b2b6: Set global field values

## 3.4.2

### Patch Changes

- 5fe2192: Fix portal range options in query and create/update types
  Fixes [#100](https://github.com/proofsh/fmdapi/issues/100) and [#101](https://github.com/proofsh/fmdapi/issues/101)

## 3.4.0

### Minor Changes

- Handle dateformats option of DataAPI

### Patch Changes

- add more exports to index

## 3.3.10

### Patch Changes

- 28067f8: fix list all method

## 3.3.8

### Patch Changes

- don't reimport config statement

## 3.3.6

### Patch Changes

- fix wv find

## 3.3.5

### Patch Changes

- 63f1da5: Update generated comment header

## 3.3.4

### Patch Changes

- 7b2cadd: Add type validation helper functions for detecting Otto API keys

## 3.3.3

### Patch Changes

- a31c94c: add export for `tokenStores`
  adjust offset for automatic pagination functions

## 3.3.2

### Patch Changes

- don't rename limit param for find request

## 3.3.1

### Patch Changes

- fix offset param in find queries

## 3.3.0

### Minor Changes

- Add support for OttoFMS proxy

## 3.2.15

### Patch Changes

- e4d536e: Update findAll method similar to listAll method; offset fix
- 08e951d: Fix ReferenceError: \_\_dirname is not defined

## 3.2.14

### Patch Changes

- fix: remove offset if 0

## 3.2.13

### Patch Changes

- fix: listAll pagination offset

## 3.2.10

### Patch Changes

- use absolute imports

## 3.2.9

### Patch Changes

- remove node-fetch dep

## 3.2.8

### Patch Changes

- update packages

## 3.2.7

### Patch Changes

- add types decl to package.json

## 3.2.4

### Patch Changes

- improve exports

## 3.2.3

### Patch Changes

- add wv path to export
- 4fff462: allow no params to listAll method

## 3.2.2

### Patch Changes

- b604cf6: remove webviewer import from main index

## 3.2.1

### Patch Changes

- 8146800: add removeFMTableNames to main export

## 3.2.0

### Minor Changes

- 30aa8a9: Add Web Viewer Client
  You can now use easily use this package with FileMaker webviewer integrations! Simply add @proofgeist/fm-webviewer-fetch to your project and specify the FM Script Name that runs the Execute Data API command in the fmschema.config file. Now you'll have autogenerated types for your FileMaker layouts but without sending calls via the network!

## 3.1.0

### Minor Changes

- c4f2345: Support portal fields in query type

### Patch Changes

- 8fd05d8: fix: add more error trapping when importing config file in codegen CLI

## 3.0.10

### Patch Changes

- 6745dd2: fix Codegen on Windows systems

## 3.0.9

### Patch Changes

- fix: remove fetch param from passing through to FM

## 3.0.8

- fix: file return types to conform to zod validator
- fix: if no token store is provided, default memory store was not being imported correctly
- fix: memory token store would throw error during zod validation
- add back default export
- support commonJS and module imports in codegen cli
- improve cli, supports .mjs config file by default
- 129f9a6: fix codegen import

## 3.0.0

### Major Changes

- 5c2f0d2: Use native fetch (Node 18+).

  This package now requires Node 18+ and no longer relys on the `node-fetch` package.
  Each method supports passing additional options to the `fetch` function via the `fetch` parameter. This is useful if used within a framework that overrides the global `fetch` function (such as Next.js).

### Minor Changes

- 5c2f0d2: Custom functions to override where the temporary access token is stored
- add LocalStorage and Upstash helper methods for token store
