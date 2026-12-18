# @proofkit/fmodata

## 0.3.0

### Minor Changes

- 5eff065: Upgrade `@fetchkit/ffetch` to v5 and `commander` to v15.
  
  - **Node engines raised to `^22.12.0 || ^24.0.0 || ^26.0.0`** (commander 15 is ESM-only and needs Node 22.12+). On Node 22.0–22.11, upgrade Node.
  - `fetchClientOptions` keeps accepting the ffetch 4 options: `dedupe`, `dedupeHashFn`, `dedupeTTL`, `dedupeSweepInterval`, `circuit`, and `hooks.onCircuitOpen`/`onCircuitClose`. fmodata translates them into ffetch 5 plugins.
  - `circuit` keeps ffetch 4 semantics via an fmodata plugin: the 5xx/429 response that trips the circuit is still returned (so e.g. `SchemaLockedError` is reported), later requests fail with `CircuitOpenError`, and a blocked request calls its own `hooks.onCircuitOpen` (falling back to the connection's). Don't swap it for ffetch 5's `circuitPlugin` unless you want that plugin's behavior: it rejects the tripping request with `CircuitOpenError` and drops the FileMaker error. Remaining differences from ffetch 4: circuit hooks are awaited, and `onCircuitClose` now fires when a request succeeds after the circuit was open (ffetch 4 never called it).
  - New: `fetchClientOptions.plugins` installs any ffetch 5 plugin. `FFetchOptions` is now fmodata's own type (ffetch 5 options plus the legacy ones above); new type exports `FFetchRequestOptions`, `FFetchHooks`, `DedupeHashParams`, `ClientPlugin`.
  - ffetch 5 behavior changes: native timeouts and aborts are classified as `TimeoutError`/`AbortError`, Node network failures reject with `NetworkError` instead of `RetryLimitError`, retried requests resend their body, and errors thrown in `transformResponse`/`after` hooks now reject the request.
  
  Migration: only needed if you import `@fetchkit/ffetch` yourself (use `import { createClient }`, the default export was removed) or match on `RetryLimitError` for network failures (check `NetworkError` too).

### Patch Changes

- 47f7022: Build with Vite 8 / tsdown 0.23. Fix published `.d.ts` imports: typegen and better-auth no longer reference workspace paths (`../../fmdapi/src.js`), webviewer adapter types import `@proofkit/fmdapi/adapters/core` instead of a dist path. Exports unchanged.
  
  Compiled JS now targets Vite's `baseline-widely-available` browsers (Chrome 111, Edge 111, Firefox 114, Safari 16.4) instead of ES2020, so output may use native class fields, `??=` and similar syntax. If you ship `@proofkit/fmdapi` or `@proofkit/webviewer` to older browsers or WebViews without transpiling dependencies, configure your bundler to transpile them.
- 117bcab: Fix count queries against FileMaker Server. `list().count()` now reads the OData 4.01 `@count` shorthand that FileMaker returns with `odata.metadata=none`, as well as `@odata.count`. `count()` no longer sends `Prefer: fmodata.entity-ids` on `/$count` requests, which made FileMaker Server answer 404 "Table '$count' not defined"; entity ids are still used in the URL path and filter.
- 9cf66b1: Honor configured retries, timeouts, and other client options when using custom fetch handlers.
- 9cf66b1: Preserve question marks and raw control characters in FileMaker JSON strings while converting bare question marks to null.
- 9cf66b1: Expose webhook failure counters and typed pending operations, including delivery attempts and error details.
- 6b103ee: Update intent skills packaging for @tanstack/intent 0.5. Removed the `intent` bin shim (`bin/intent.js`): it imported `@tanstack/intent/intent-library`, which 0.5 removed, so it crashed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Intent 0.5 discovers skills via the `tanstack-intent` keyword, so no bin is needed. Use `npx @tanstack/intent@latest list` / `install` instead of the package's `intent` bin. Skill code examples now pass `intent validate` type checks.

## 0.2.1

### Patch Changes

- fe7191a: Clean up dependencies that triggered `pnpm audit` advisories for consumers.
  - `@proofkit/fmodata`: require `amazon-cognito-identity-js` ^6.3.22, which depends on patched `js-cookie` ^3.0.7 instead of 2.2.1.
  - `@proofkit/better-auth`: move build-only tooling (`vite`, `@tanstack/vite-config`) to `devDependencies` so consumers no longer install `vite-plugin-dts`, `@microsoft/api-extractor`, and their vulnerable transitive dependencies. Bump runtime CLI dependencies (`c12`, `chalk`, `commander`, `fs-extra`) to their latest patched releases.

## 0.2.0

### Minor Changes

- 368778e: Migrate to Effect v4, updating services, generators, error handling, and retry schedules.
  Custom Effect layers must use v4 services and APIs.

## 0.1.2

### Patch Changes

- 69fcc55: Move skill package metadata under the Intent metadata frontmatter key.

## 0.1.1

### Patch Changes

- b62a73c: Restrict Node engines to 22, 24, or 26.

## 0.1.0

### Minor Changes

- 2f0f8f3: Add Claris ID auth support for `fmodata` FileMaker Cloud connections, including CLI and typegen env/config support.
- c5efdbd: fix(fmodata): align webhook types with actual FM OData API response

  BREAKING: `WebhookListResponse`, `WebhookInfo`, and `WebhookAddResponse` property names changed to match what the API actually returns:
  - `Status` → `status`, `WebHook` → `webhooks`
  - `webHookID` → `webhookID`, `url` → `webhook`
  - `webHookResult` → `webhookResult`

- 78a9f70: Add `fmodata` CLI binary for database operations:
  - `records` — query, create, update, delete FileMaker records
  - `schema` — inspect and manage database schema
  - `metadata` — access FileMaker metadata and system information, including a `metadata fields --table <name>` subcommand for listing field names (with `--details` for type/nullable info)
  - `scripts` — execute FileMaker scripts
  - `webhooks` — manage webhook subscriptions and configuration

- 7906ee8: Add `ROWID` record locator support to `fmodata` single-record APIs.
  - Allow `db.from(table).get({ ROWID: 2 })`
  - Add `update(data).byRowId(2)`
  - Add `delete().byRowId(2)`

- 553d386: Add OData string functions: `matchesPattern`, `tolower`, `toupper`, `trim`
- de21bbe: Add select("all") to override defaultSelect on a per-query basis
- ac7c9f4: Split the fmodata count API into 2 flows. `db.from(table).count()` now runs a count-only query against the `/$count` endpoint, while `db.from(table).list().count()` keeps the list query and returns `{ records, count }` from a single request. This improves pagination ergonomics and avoids forcing two requests when rows and total count are both needed.

### Patch Changes

- b075656: Fix OData batch requests:
  - Use canonical FileMaker OData path format for batch sub-request URLs by stripping the Otto proxy prefix (`/otto/`) and `.fmp12` extension from database names inside multipart batch bodies (FileMaker's OData engine processes those directly).
  - Preserve caller-supplied `Content-Type` headers so the multipart boundary required by OData batch requests isn't overwritten.
  - Handle missing `Location` headers in batch insert/update sub-responses gracefully (return ROWID -1 instead of throwing `InvalidLocationHeaderError`).

- 3d8cd82: Fix `insert()` and `update(..., { returnFullRecord: true })` to preserve merged `Prefer` headers for `fmodata.include-specialcolumns` and `fmodata.entity-ids`, and return special columns in typed full-record mutation responses.
- 840c7c1: Quote date/time/timestamp values correctly in OData filters, and fix `Database.from()` mutating shared `_useEntityIds` state.
- c72543a: Allow `Date` objects as the second parameter for date, time, and timestamp filter operators (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`). Values are serialized to OData-friendly ISO strings (`YYYY-MM-DD` for date, `HH:mm:ss` for time, full ISO 8601 for timestamp).
- b727425: Fix `navigate()` to include the parent table in the URL when `defaultSelect` is `"schema"` or an object (#107), and to preserve per-table `useEntityIds` settings.
- 638f432: Stop overwriting caller-supplied `Accept` headers. `getMetadata({ format: "xml" })` previously had `Accept: application/xml` clobbered with `application/json`. The default is now only applied when the caller hasn't specified one — this also unblocks `@proofkit/typegen` for fmodata configs.
- e229b35: Add configurable database name normalization for OData and webhook requests, and fix `getMetadata()` key lookup when FileMaker Server returns the database name without the `.fmp12` extension.
- e0a9443: Return structured query errors for invalid entity-id table refs and unresolved filter operands instead of throwing or sending malformed OData filters.
- c0ab6fd: Quote reserved `ID` field names case-insensitively in OData selects and filters.
- 4072415: Add `useEntityIds` override parameter to `getQueryString()` on `QueryBuilder` and `RecordBuilder`, allowing users to override entity ID usage when inspecting query strings without executing requests.
- f3980b1: Update agent skill content: add warnings to prevent manually adding fields or inventing entity IDs in generated schema files.

## 0.1.0-beta.42

### Patch Changes

- ee4c951: Preserve caller-supplied `Content-Type` headers so OData batch requests keep their required multipart boundary.

## 0.1.0-beta.41

### Patch Changes

- e229b35: Add configurable database name normalization for OData and webhook requests.

## 0.1.0-beta.40

### Patch Changes

- 638f432: Fix `_makeRequestEffect` unconditionally overwriting the caller-supplied `Accept` header. `getMetadata({ format: "xml" })` was setting `Accept: application/xml` which got clobbered with `application/json`, causing the server to return JSON metadata that was then mis-cast to a string and handed to fast-xml-parser. Now the default Accept is only applied when the caller hasn't specified one. This unblocks `@proofkit/typegen` for fmodata configs.

## 0.1.0-beta.39

### Minor Changes

- 2f0f8f3: Add Claris ID auth support for `fmodata` FileMaker Cloud connections, including CLI and typegen env/config support.
- 7906ee8: Add `ROWID` record locator support to `fmodata` single-record APIs.
  - Allow `db.from(table).get({ ROWID: 2 })`
  - Add `update(data).byRowId(2)`
  - Add `delete().byRowId(2)`

- ac7c9f4: Split the fmodata count API into 2 flows. `db.from(table).count()` now runs a count-only query against the `/$count` endpoint, while `db.from(table).list().count()` keeps the list query and returns `{ records, count }` from a single request. This improves pagination ergonomics and avoids forcing two requests when rows and total count are both needed.

### Patch Changes

- 3d8cd82: Fix `insert()` and `update(..., { returnFullRecord: true })` to preserve merged `Prefer` headers for `fmodata.include-specialcolumns` and `fmodata.entity-ids`, and return special columns in typed full-record mutation responses.
- c0ab6fd: Quote reserved `ID` field names case-insensitively in OData selects and filters.

## 0.1.0-beta.38

### Patch Changes

- b075656: Fix batch sub-request URLs to use canonical FileMaker OData path format. Strips the Otto proxy prefix (`/otto/`) and `.fmp12` file extension from database names in sub-request URLs inside multipart batch bodies, which are processed directly by FileMaker's OData engine. Also fix `InvalidLocationHeaderError` in batch insert/update sub-responses by gracefully handling missing Location headers (returns ROWID -1 instead of throwing).

## 0.1.0-beta.37

### Patch Changes

- e6889d0: Update skill content

## 0.1.0-beta.36

### Patch Changes

- e0a9443: Return structured query errors for invalid entity-id table refs and unresolved filter operands instead of throwing or sending malformed OData filters

## 0.1.0-beta.35

### Patch Changes

- b73b0d7: - cli: Revamp the Web Viewer Vite template and harden `proofkit init` (ignore hidden files, improve non-interactive prompts, stop generating Cursor rules).
  - cli: Install typegen skills locally when scaffolding projects.
  - typegen: Add optional `fmMcp` config for using an FM MCP proxy during metadata fetching.
  - fmdapi/fmodata/webviewer: Add initial Codex skills for client and integration workflows.

## 0.1.0-beta.34

### Minor Changes

- ce73357: Add metadata fields subcommand for listing table field names and metadata
  - New `fmodata metadata fields` CLI command to list fields for a specific table
  - Support `--table` option to specify target table (required)
  - Support `--details` flag to include field metadata (type, nullable, etc)
  - Simplifies field inspection workflow vs full metadata export

## 0.1.0-beta.33

### Patch Changes

- 5544f68: - cli: Revamp the Web Viewer Vite template and harden `proofkit init` (ignore hidden files, improve non-interactive prompts, stop generating Cursor rules).
  - cli: Install typegen skills locally when scaffolding projects.
  - typegen: Add optional `fmHttp` config for using an FM HTTP proxy during metadata fetching.
  - fmdapi/fmodata/webviewer: Add initial Codex skills for client and integration workflows.
- f3980b1: Add warnings to agent skills to prevent manually adding fields or inventing entity IDs in generated schema files; deduplicate common mistakes across skills with cross-refs to typegen-setup

## 0.1.0-beta.32

### Minor Changes

- 78a9f70: Add CLI binary with commands for records, schema, metadata, scripts, and webhooks
  - New `fmodata` command-line interface for database operations
  - Records command: Query, create, update, delete FileMaker records
  - Schema command: Inspect and manage database schema
  - Metadata command: Access FileMaker metadata and system information
  - Scripts command: Execute FileMaker scripts
  - Webhooks command: Manage webhook subscriptions and configuration

- de21bbe: Add select("all") to override defaultSelect on a per-query basis

### Patch Changes

- 1acca57: Update docs AI agent integration instructions

  Updated quick-start and index docs to reference npx @tanstack/intent@latest instead of npx skills

## 0.1.0-beta.31

### Minor Changes

- c5efdbd: fix(fmodata): align webhook types with actual FM OData API response

  BREAKING: `WebhookListResponse`, `WebhookInfo`, and `WebhookAddResponse` property names changed to match what the API actually returns:
  - `Status` → `status`, `WebHook` → `webhooks`
  - `webHookID` → `webhookID`, `url` → `webhook`
  - `webHookResult` → `webhookResult`

### Patch Changes

- 2cddedf: Fix `getMetadata()` key lookup when FileMaker Server returns the database name without `.fmp12` extension. Upgrade better-auth to 1.5.x (`createAdapter` → `createAdapterFactory`, removed `getAdapter`).

## 0.1.0-beta.29

### Patch Changes

- Allow Date objects as the second parameter for date, time, and timestamp filter operators (eq, ne, gt, gte, lt, lte). Date values are serialized to OData-friendly ISO strings (YYYY-MM-DD for date, HH:mm:ss for time, full ISO 8601 for timestamp).

## 0.1.0-beta.28

### Patch Changes

- 6c6b569: Fix navigate() losing per-table useEntityIds after Database.from() mutation fix

## 0.1.0-beta.27

### Patch Changes

- 840c7c1: Fix unquoted date/time/timestamp values in OData filters and fix `Database.from()` mutating shared `_useEntityIds` state

## 0.1.0-beta.26

### Minor Changes

- 553d386: Add OData string functions: `matchesPattern`, `tolower`, `toupper`, `trim`

## 0.1.0-beta.25

### Patch Changes

- 69fd3fb: BREAKING(@proofkit/better-auth): Use fmodata Database object instead of raw OData config.
  Config now requires `database` (fmodata Database instance) instead of
  `odata: { serverUrl, auth, database }`.
  Enables fetch override via FMServerConnection's fetchClientOptions.

## 0.1.0-beta.24

### Patch Changes

- b727425: Fix navigate() not including parent table in URL when defaultSelect is "schema" or object (#107)

## 0.1.0-beta.23

### Patch Changes

- 863e1e8: Update tooling to Biome

## 0.1.0-beta.22

### Patch Changes

- 4072415: Add `useEntityIds` override parameter to `getQueryString()` methods in QueryBuilder and RecordBuilder, allowing users to override entity ID usage when inspecting query strings without executing requests.

## 0.1.0-beta.21

### Minor Changes

- Beta release

## 0.0.0

Initial setup of the package.
