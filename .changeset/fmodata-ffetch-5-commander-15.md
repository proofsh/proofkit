---
"@proofkit/fmodata": minor
---

Upgrade `@fetchkit/ffetch` to v5 and `commander` to v15.

- **Node engines raised to `^22.12.0 || ^24.0.0 || ^26.0.0`** (commander 15 is ESM-only and needs Node 22.12+). On Node 22.0–22.11, upgrade Node.
- `fetchClientOptions` keeps accepting the ffetch 4 options: `dedupe`, `dedupeHashFn`, `dedupeTTL`, `dedupeSweepInterval`, `circuit`, and `hooks.onCircuitOpen`/`onCircuitClose`. fmodata translates them into ffetch 5 plugins.
- `circuit` keeps ffetch 4 semantics via an fmodata plugin: the 5xx/429 response that trips the circuit is still returned (so e.g. `SchemaLockedError` is reported), later requests fail with `CircuitOpenError`, and a blocked request calls its own `hooks.onCircuitOpen` (falling back to the connection's). Don't swap it for ffetch 5's `circuitPlugin` unless you want that plugin's behavior: it rejects the tripping request with `CircuitOpenError` and drops the FileMaker error. Remaining differences from ffetch 4: circuit hooks are awaited, and `onCircuitClose` now fires when a request succeeds after the circuit was open (ffetch 4 never called it).
- New: `fetchClientOptions.plugins` installs any ffetch 5 plugin. `FFetchOptions` is now fmodata's own type (ffetch 5 options plus the legacy ones above); new type exports `FFetchRequestOptions`, `FFetchHooks`, `DedupeHashParams`, `ClientPlugin`.
- ffetch 5 behavior changes: native timeouts and aborts are classified as `TimeoutError`/`AbortError`, Node network failures reject with `NetworkError` instead of `RetryLimitError`, retried requests resend their body, and errors thrown in `transformResponse`/`after` hooks now reject the request.

Migration: only needed if you import `@fetchkit/ffetch` yourself (use `import { createClient }`, the default export was removed) or match on `RetryLimitError` for network failures (check `NetworkError` too).
