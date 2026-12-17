---
"@proofkit/typegen": minor
---

Upgrade runtime deps: @hono/node-server 2 (fixes GHSA-rmxm-3fg6-px4f), @hono/zod-validator 0.9, @clack/prompts 1, execa 10, open 11, commander 15; hono to latest 4.x. Drop unused type-fest. Now requires Node `^22.12.0 || ^24.0.0 || ^26.0.0` (new `engines` field). No change to CLI flags, programmatic API, `./webui-server` types, or generated output.
