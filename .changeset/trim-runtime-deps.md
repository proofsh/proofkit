---
"@proofkit/fmdapi": patch
"@proofkit/typegen": patch
---

Move build-only tooling (`@tanstack/vite-config`, `vite`) out of runtime `dependencies` so installs no longer pull in `vite-plugin-dts`, `api-extractor`, and an extra copy of TypeScript. `@proofkit/fmdapi` also drops unused `chalk`, `commander`, and `ts-morph` dependencies and moves `dotenv` to dev-only.
