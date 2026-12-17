---
"@proofkit/fmdapi": patch
"@proofkit/fmodata": patch
"@proofkit/typegen": patch
"@proofkit/webviewer": patch
"@proofkit/better-auth": patch
---

Build with Vite 8 / tsdown 0.23. Fix published `.d.ts` imports: typegen and better-auth no longer reference workspace paths (`../../fmdapi/src.js`), webviewer adapter types import `@proofkit/fmdapi/adapters/core` instead of a dist path. JS output now targets Vite's `baseline-widely-available` (native class fields etc.); exports unchanged.
