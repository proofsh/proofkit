---
name: webviewer-integration
description: >
  webviewer fmFetch callFMScript WebViewerAdapter globalSettings setWebViewerName
  SendCallback window.FileMaker browser-only FileMaker Web Viewer script execution
  fire-and-forget FMScriptOption PerformScript callback fetchId handleFmWVFetchCallback
  batching containerUpload ContainerUploadTimeoutError PK_container_upload
metadata:
  type: core
  library: proofkit
  library_version: "3.4.0"
sources:
  - "proofsh/proofkit:packages/webviewer/src/main.ts"
  - "proofsh/proofkit:packages/webviewer/src/adapter.ts"
  - "proofsh/proofkit:apps/docs/content/docs/webviewer/*.mdx"
---

## Setup

This package assumes the user has already added specific layouts, scripts, etc into their FileMaker file. This is accomplished using a FileMaker add-on, downloaded during the setup process if the project was created using @proofkit/cli, but the user must still manually install the add-on in their FileMaker file.
To download the latest version of the add-on to the user's computer, run `npx -y @proofkit/cli@beta add addon webviewer` in any directory.

Install the package and set the webviewer name before calling any scripts.



```ts
import { fmFetch, globalSettings } from "@proofkit/webviewer";

// Must match the Layout Object Name of the Web Viewer in FileMaker
globalSettings.setWebViewerName("web");

// Call a FM script and await the result
const result = await fmFetch("MyScript", { key: "value" });
```

To generate `@proofkit/fmdapi` clients that work with `WebViewerAdapter`, run typegen with FM MCP mode enabled (see the **typegen-fmdapi** skill in `@proofkit/fmdapi`):

```bash
npx @proofkit/typegen@beta
```

The `setWebViewerName` call is required for `fmFetch` to work. It tells the FM `SendCallback` script which webviewer to call back into. Set it once at app initialization.

## Core Patterns

### fmFetch -- call script, await result

`fmFetch` calls a FileMaker script via `window.FileMaker.PerformScript` and returns a Promise that resolves when the FM script calls `SendCallback` with the matching `fetchId`.

```ts
import { fmFetch } from "@proofkit/webviewer";

// With type parameter (unsafe cast -- validate with zod if needed)
type Customer = { id: string; name: string };
const customer = await fmFetch<Customer>("GetCustomer", { id: "123" });
```

The FM script receives a JSON parameter with two keys:
- `data` -- whatever you passed as the second argument
- `callback` -- object containing `fetchId`, `fn`, and `webViewerName`

The FM script must extract `callback`, attach the result, and call `SendCallback`:

```
Set Variable [ $json ; Get(ScriptParameter) ]
Set Variable [ $callback ; JSONGetElement($json ; "callback") ]
Set Variable [ $data ; JSONGetElement($json ; "data") ]

# ... do work, build $result ...

Set Variable [ $callback ; JSONSetElement($callback ;
  ["result"; $result; JSONObject];
  ["webViewerName"; "web"; JSONString])
]
Perform Script [ "SendCallBack" ; $callback ]
```

### callFMScript -- fire-and-forget

`callFMScript` calls a FileMaker script with no callback. Use when you don't need a return value.

```ts
import { callFMScript, FMScriptOption } from "@proofkit/webviewer";

// Basic call
callFMScript("NavigateToLayout", { layout: "Customers" });

// With script execution option
callFMScript("RunReport", { id: "42" }, FMScriptOption.HALT);
```

`FMScriptOption` values: `CONTINUE` ("0"), `HALT` ("1"), `EXIT` ("2"), `RESUME` ("3"), `PAUSE` ("4"), `SUSPEND_AND_RESUME` ("5").

### WebViewerAdapter -- Data API via local scripts

`WebViewerAdapter` implements the `@proofkit/fmdapi` `Adapter` interface, routing Data API calls through a FM script that uses the `Execute FileMaker Data API` script step. No network auth needed.

```ts
import { DataApi } from "@proofkit/fmdapi";
import { WebViewerAdapter } from "@proofkit/webviewer/adapter";

const client = DataApi({
  adapter: new WebViewerAdapter({ scriptName: "PK_execute_data_api" }),
  layout: "API_Customers",
});

// Now use standard fmdapi methods
const records = await client.list();
const found = await client.findOne({ query: { id: "===1234" } });
```

The adapter supports `list`, `listAll`, `find`, `findAll`, `get`, `create`, `update`, `delete`, `layoutMetadata` and `containerUpload`. Only `executeScript` throws; use `fmFetch` or `callFMScript` instead.

### Batching

`WebViewerAdapter` batches by default: Data API calls made on the same adapter instance within a short window (8 ms, up to 20 requests) go to FileMaker in one script call. FileMaker still runs the operations one after another inside that script, so batching saves Web Viewer bridge round trips, not FileMaker work. It needs ProofKit add-on 3.0 or later. With an older add-on the adapter logs a warning and falls back to one request per script call.

```ts
import { DataApi } from "@proofkit/fmdapi";
import { WebViewerAdapter } from "@proofkit/webviewer/adapter";

const adapter = new WebViewerAdapter({
  scriptName: "PK_execute_data_api",
  batch: { windowMs: 16, maxSize: 10 }, // or `false`: requests stay unbatched unless they pass `batch: true`
});

const client = DataApi({ adapter, layout: "API_Customers" });

await client.list({ batch: false, limit: 10 }); // keep this one call out of a batch
```

`listAll()` and `findAll()` read one bounded page first, then fetch the remaining pages as bounded `read` requests, which can be batched. Tune the page `limit` separately from `maxSize`; page size often matters more, especially on wide or container-heavy layouts.

### Container uploads

`containerUpload` Base64-encodes the file and passes it to the add-on's `PK_container_upload` script, which decodes it into the field. It never goes through the Data API script and never batches. It requires `@proofkit/webviewer` 3.3.0 or later, FileMaker Pro 22.0 or later, and an add-on that includes `PK_container_upload`.

```ts
import { DataApi } from "@proofkit/fmdapi";
import { ContainerUploadTimeoutError, WebViewerAdapter } from "@proofkit/webviewer/adapter";

const client = DataApi({
  adapter: new WebViewerAdapter({
    scriptName: "PK_execute_data_api",
    container: {
      scriptName: "PK_container_upload", // default
      timeoutMs: 60_000, // default; 0 waits forever
      maxFileBytes: 20 * 1024 * 1024, // default; checked before encoding, 0 disables
    },
  }),
  layout: "API_Assets",
});

// Pass a File, not a bare Blob: FileMaker's Base64Decode needs a file name with an extension
const file = new File([await (await fetch("/signature.png")).blob()], "signature.png", { type: "image/png" });

try {
  await client.containerUpload({ containerFieldName: "Photo", file, recordId: 3 });
} catch (error) {
  if (error instanceof ContainerUploadTimeoutError) {
    // error.outcome is "unknown": FileMaker may still commit the write.
    // Report it as unknown rather than failed, and refetch the record before retrying.
  }
  throw error;
}
```

Only repetition 1 is supported. Errors come back as `FileMakerError` with the FileMaker code (`101` missing record, `102` field not on layout, `105` missing layout, `306` stale `modId`). Reading a container has no helper: write a script that returns `Base64EncodeRFC ( 4648 ; field )` plus the file name, and call it with `fmFetch`. See `apps/docs/content/docs/webviewer/containers.mdx`.

### FM script callback setup

For `fmFetch` to resolve, the FM side needs two scripts:

1. **Your script** -- receives the parameter, does work, attaches result to callback, calls `SendCallback`
2. **SendCallback** -- provided by the ProofKit addon. Calls `Perform JavaScript in Web Viewer` targeting the webviewer named in the callback, invoking `handleFmWVFetchCallback(result, fetchId)`.

The JS side registers callbacks in a map keyed by UUID (`fetchId`). When `handleFmWVFetchCallback` fires, it looks up and invokes the matching callback, resolving the Promise.

## Common Mistakes

### [CRITICAL] Importing webviewer package in server-side code

Wrong:
```ts
// app/api/route.ts (Next.js API route -- runs on server)
import { fmFetch } from "@proofkit/webviewer";

export async function GET() {
  const data = await fmFetch("GetData", {});
  return Response.json(data);
}
```

Correct:
```ts
// components/DataLoader.tsx (client component -- runs in Web Viewer)
"use client";
import { fmFetch } from "@proofkit/webviewer";

export function DataLoader() {
  const load = async () => {
    const data = await fmFetch("GetData", {});
  };
  // ...
}
```

`@proofkit/webviewer` depends on `window.FileMaker`, which is only injected by FileMaker into Web Viewer contexts. Importing it in server code or standard browsers will fail at runtime.
Source: `packages/webviewer/src/main.ts` lines 111-115, `apps/docs/content/docs/webviewer/index.mdx`

### [CRITICAL] fmFetch promise never resolves

Wrong:
```
# FM Script -- missing SendCallback call
Set Variable [ $json ; Get(ScriptParameter) ]
Set Variable [ $data ; JSONGetElement($json ; "data") ]
# ... do work ...
Exit Script [ $result ]
```

Correct:
```
# FM Script -- calls SendCallback with matching webViewerName
Set Variable [ $json ; Get(ScriptParameter) ]
Set Variable [ $callback ; JSONGetElement($json ; "callback") ]
Set Variable [ $data ; JSONGetElement($json ; "data") ]
# ... do work, build $result ...
Set Variable [ $callback ; JSONSetElement($callback ;
  ["result"; $result; JSONObject];
  ["webViewerName"; "web"; JSONString])
]
Perform Script [ "SendCallBack" ; $callback ]
```

The FM script must call `SendCallback` with the correct `webViewerName` and the original `fetchId` (embedded in `$callback`). If `SendCallback` is never called, or called with the wrong webviewer name, the JS Promise hangs forever. Also ensure the script does not exit/halt early or navigate away from the layout containing the webviewer.
Source: `apps/docs/content/docs/webviewer/troubleshooting.mdx`, `packages/webviewer/src/main.ts` lines 79-87

### [HIGH] Calling FM scripts before window.FileMaker is available

Wrong:
```ts
// Runs immediately on page load
import { callFMScript } from "@proofkit/webviewer";
callFMScript("Init", {});
```

Correct:
```ts no-check
import { callFMScript } from "@proofkit/webviewer";

// Wait for FileMaker to inject the JS bridge
function waitForFileMaker(): Promise<void> {
  return new Promise((resolve) => {
    if (window.FileMaker) return resolve();
    const interval = setInterval(() => {
      if (window.FileMaker) {
        clearInterval(interval);
        resolve();
      }
    }, 100);
  });
}

await waitForFileMaker();
callFMScript("Init", {});
```

FileMaker injects `window.FileMaker` after the page loads. Calling `callFMScript` or `fmFetch` before it exists throws: `"window.FileMaker was not available at the time this function was called"`.
Source: `packages/webviewer/src/main.ts` lines 111-115, `apps/docs/content/docs/webviewer/troubleshooting.mdx`

### [HIGH] Using executeScript via WebViewerAdapter

Wrong:
```ts
import { DataApi } from "@proofkit/fmdapi";
import { WebViewerAdapter } from "@proofkit/webviewer/adapter";

const client = DataApi({
  adapter: new WebViewerAdapter({ scriptName: "PK_execute_data_api" }),
  layout: "API_Customers",
});

// Throws at runtime
await client.executeScript({ script: "SomeScript", scriptParam: "param" });
```

Correct:
```ts
import { DataApi } from "@proofkit/fmdapi";
import { WebViewerAdapter } from "@proofkit/webviewer/adapter";
import { fmFetch, callFMScript } from "@proofkit/webviewer";

const client = DataApi({
  adapter: new WebViewerAdapter({ scriptName: "PK_execute_data_api" }),
  layout: "API_Customers",
});

// Use fmdapi client for CRUD operations
const records = await client.list();

// Use webviewer functions for script execution
const result = await fmFetch("SomeScript", { param: "value" });
callFMScript("FireAndForget", {});
```

`WebViewerAdapter.executeScript()` explicitly throws. Use `fmFetch` or `callFMScript` from `@proofkit/webviewer` to run scripts directly. (`containerUpload` is supported; see Container uploads above.)
Source: `packages/webviewer/src/adapter.ts`, `executeScript`

### [CRITICAL] Accessing window.FileMaker directly instead of library functions

Wrong:
```ts no-check
// Bypasses callback tracking, loses type safety
window.FileMaker.PerformScript("MyScript", JSON.stringify({ key: "value" }));
```

Correct:
```ts
import { callFMScript, fmFetch } from "@proofkit/webviewer";

// Fire-and-forget
callFMScript("MyScript", { key: "value" });

// Or with response
const result = await fmFetch("MyScript", { key: "value" });
```

Calling `window.FileMaker.PerformScript` directly bypasses the callback registration system. `fmFetch` won't work because the script parameter won't contain the `callback` object with `fetchId`. The library also handles JSON serialization and the `PerformScriptWithOption` variant automatically.
Source: `packages/webviewer/src/main.ts` lines 79-87, 92-122

### [HIGH] Creating a separate WebViewerAdapter per client

Wrong:
```ts
import { DataApi } from "@proofkit/fmdapi";
import { WebViewerAdapter } from "@proofkit/webviewer/adapter";

// Each adapter has its own batch queue, so these calls cannot share a script call
const customersClient = DataApi({
  adapter: new WebViewerAdapter({ scriptName: "PK_execute_data_api" }),
  layout: "API_Customers",
});
const ordersClient = DataApi({
  adapter: new WebViewerAdapter({ scriptName: "PK_execute_data_api" }),
  layout: "API_Orders",
});

const [customers, orders] = await Promise.all([customersClient.list(), ordersClient.list()]);
```

Correct:
```ts
import { DataApi } from "@proofkit/fmdapi";
import { WebViewerAdapter } from "@proofkit/webviewer/adapter";

// One shared adapter: concurrent calls are coalesced into one FileMaker script call
const adapter = new WebViewerAdapter({ scriptName: "PK_execute_data_api" });
const customersClient = DataApi({ adapter, layout: "API_Customers" });
const ordersClient = DataApi({ adapter, layout: "API_Orders" });

const [customers, orders] = await Promise.all([customersClient.list(), ordersClient.list()]);
```

FileMaker runs Web Viewer scripts one at a time, so concurrency never makes FileMaker itself faster. Batching is per adapter instance, so share one adapter across clients and let concurrent Data API calls ride in one script call. Plain `fmFetch` calls are not batched: each one queues behind the last, so keep their count low and avoid firing many at once.
Source: `apps/docs/content/docs/webviewer/batching.mdx`, `packages/webviewer/src/adapter.ts`

## References

- **fmdapi-client**: `WebViewerAdapter` implements the `Adapter` interface from `@proofkit/fmdapi`. CRUD methods (`list`, `listAll`, `find`, `findAll`, `get`, `create`, `update`, `delete`) and `containerUpload` work identically to the network-based adapter. See the fmdapi-client skill for method signatures and query patterns.
