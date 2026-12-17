---
"@proofkit/better-auth": patch
"@proofkit/fmdapi": patch
"@proofkit/fmodata": patch
"@proofkit/webviewer": patch
---

Update intent skills packaging for @tanstack/intent 0.5. Removed the `intent` bin shim (`bin/intent.js`): it imported `@tanstack/intent/intent-library`, which 0.5 removed, so it crashed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Intent 0.5 discovers skills via the `tanstack-intent` keyword, so no bin is needed. Use `npx @tanstack/intent@latest list` / `install` instead of the package's `intent` bin. Skill code examples now pass `intent validate` type checks.
