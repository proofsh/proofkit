# @proofkit/webviewer

## 3.4.0

### Minor Changes

- 47f7022: Build with Vite 8 / tsdown 0.23. Fix published `.d.ts` imports: typegen and better-auth no longer reference workspace paths (`../../fmdapi/src.js`), webviewer adapter types import `@proofkit/fmdapi/adapters/core` instead of a dist path. Exports unchanged.
  
  Compiled JS now targets Vite's `baseline-widely-available` browsers (Chrome 111, Edge 111, Firefox 114, Safari 16.4) instead of ES2020, so output may use native class fields, `??=` and similar syntax. If you ship `@proofkit/fmdapi` or `@proofkit/webviewer` to older browsers or WebViews without transpiling dependencies, configure your bundler to transpile them.

### Patch Changes

- 6b103ee: Update intent skills packaging for @tanstack/intent 0.5. Removed the `intent` bin shim (`bin/intent.js`): it imported `@tanstack/intent/intent-library`, which 0.5 removed, so it crashed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Intent 0.5 discovers skills via the `tanstack-intent` keyword, so no bin is needed. Use `npx @tanstack/intent@latest list` / `install` instead of the package's `intent` bin. Skill code examples now pass `intent validate` type checks.
- cc7a68e: Update the `webviewer-integration` agent skill: `containerUpload` is supported (it was documented as throwing), and add guidance on batching, container upload options and timeouts, `listAll`/`findAll`, and sharing one adapter across clients.

## 3.3.1

### Patch Changes

- f9a562f: Make webdirect-runtime skill discoverable for encoding/blank-app issues: description now leads with blank/empty WebDirect page and character encoding (UTF-8, Unicode, emoji, special characters, deploy_html) keywords; troubleshooting section names `deploy_html` and common non-ASCII culprits.

## 3.3.0

### Minor Changes

- 81d5f15: Implement `containerUpload` in `WebViewerAdapter`. Files are Base64-encoded and written by the add-on's `PK_container_upload` FileMaker script, which navigates by record ID with `Go to List of Records` in a new window so the Web Viewer's layout stays current. Adds a `container` adapter option for `scriptName`, `timeoutMs`, and `maxFileBytes`. Requires FileMaker Pro 22.0 or later and an add-on that includes the script. When no script answers in time the call rejects with the new exported `ContainerUploadTimeoutError`, which carries `outcome: "unknown"` because the timeout cannot stop a FileMaker script that may still commit the write. File names without an extension, and container field repetitions above 1, are rejected client-side.

### Patch Changes

- 69fcc55: Update WebViewerAdapter and FM MCP typegen guidance to use the renamed `PK_execute_data_api` FileMaker script.
- 69fcc55: Move skill package metadata under the Intent metadata frontmatter key.

## 3.2.0

### Minor Changes

- 8283691: Add default WebViewerAdapter batching with per-request `batch: true`/`batch: false` controls and a maximum batch size of 20.
  `batch: false` now disables request coalescing while still sending single-request batch payloads, falling back to the older direct request path only after an installed FileMaker add-on script reports that batching is unsupported.
  `listAll` and `findAll` now page through bounded `read` requests in the adapter, batching follow-up pages when enabled, and older FileMaker add-on scripts fall back to unbatched requests with a warning that links to batching docs.
  Docs include tuning guidance for benchmarking batch size, page size, payload size, script execution path, and ProofKit add-on version requirements against real FileMaker layouts and found sets.

## 3.1.1

### Patch Changes

- 1d65dca: Retry fmFetch when FileMaker bridge is briefly unavailable and keep callback-mode dispatch failures catchable.

## 3.1.0

### Minor Changes

- a00a480: Add typed Web Viewer command registry.

## 3.0.8

### Patch Changes

- 2a69c03: Add Next.js fmBridge helper for App Router and Pages Router dev integration.
- f744723: Add WebDirect runtime skill for refresh-safe Web Viewer apps.

## 3.0.7

### Patch Changes

- b73b0d7: Rebrand FM HTTP → FM MCP across the stack to reflect the FileMaker MCP server branding. The adapter, config fields, and all references now use `fm-mcp` / `FmMcp`. Revamps the Web Viewer Vite template and adds initial Codex skills for webviewer integration workflows.
- 5dda815: Soften the Vite FM bridge startup path when FM MCP responds but has no connected files. The dev server now logs a warning, injects a fallback bridge shim, and logs runtime errors if bridge calls are made before a file connects. Unreachable or unhealthy FM MCP still fails setup.
- 8818805: Document the `proofkit add addon webviewer` command in the Web Viewer skill and setup docs.
- f3980b1: Update agent skill content: add warnings to prevent manually adding fields or inventing entity IDs in generated schema files.

## 3.0.7-beta.5

### Patch Changes

- 7c7f70a: swap docs domain to proofkit.proof.sh

## 3.0.7-beta.4

### Patch Changes

- 8818805: Document the `proofkit add addon webviewer` command in the Web Viewer skill and setup docs.
- e6889d0: Update skill content

## 3.0.7-beta.3

### Patch Changes

- 5dda815: Soften the Vite FM bridge startup path when FM MCP responds but has no connected files. The dev server now logs a warning, injects a fallback bridge shim, and logs runtime errors if bridge calls are made before a file connects. Unreachable or unhealthy FM MCP still fails setup.

## 3.0.7-beta.2

### Patch Changes

- b73b0d7: - cli: Revamp the Web Viewer Vite template and harden `proofkit init` (ignore hidden files, improve non-interactive prompts, stop generating Cursor rules).
  - cli: Install typegen skills locally when scaffolding projects.
  - typegen: Add optional `fmMcp` config for using an FM MCP proxy during metadata fetching.
  - fmdapi/fmodata/webviewer: Add initial Codex skills for client and integration workflows.
- b73b0d7: Rebrand FM HTTP → FM MCP across the stack. The adapter, config fields, and all references now use `fm-mcp` / `FmMcp` naming to reflect the FileMaker MCP server branding.

## 3.0.7-beta.1

### Patch Changes

- 5544f68: - cli: Revamp the Web Viewer Vite template and harden `proofkit init` (ignore hidden files, improve non-interactive prompts, stop generating Cursor rules).
  - cli: Install typegen skills locally when scaffolding projects.
  - typegen: Add optional `fmHttp` config for using an FM HTTP proxy during metadata fetching.
  - fmdapi/fmodata/webviewer: Add initial Codex skills for client and integration workflows.

## 3.0.7-beta.0

### Patch Changes

- 863e1e8: Update tooling to Biome

## 3.0.6

### Patch Changes

- b28a070: Added method to support "executeScript" method required by the adapter

## 3.0.5

### Patch Changes

- eb7594a: Fix import paths

## 3.0.2

### Patch Changes

- Update readme and repo metadata

## 3.0.0

### Major Changes

- Rename to @proofkit/webviewer

# @proofgeist/fm-webviewer-fetch

## 2.2.4

### Patch Changes

- fix \_offset \_limit and \_sort params

## 2.2.0

### Minor Changes

- caf1260: Add Webviewer Adapter for @proofgeist/fmdapi v4
