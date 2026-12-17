import type { ClientPlugin, FFetchOptions as CoreFFetchOptions, Hooks as CoreHooks } from "@fetchkit/ffetch";
import type { DedupeHashParams } from "@fetchkit/ffetch/plugins/dedupe";
import { dedupePlugin } from "@fetchkit/ffetch/plugins/dedupe";
import { legacyCircuitPlugin } from "./legacy-circuit";

export type { DedupeHashParams } from "@fetchkit/ffetch/plugins/dedupe";

/** ffetch hooks, plus the circuit callbacks ffetch 4 accepted in `hooks`. */
export type FFetchHooks = CoreHooks & {
  /** Used with `circuit`. A blocked request calls its own hook, or the connection's. */
  onCircuitOpen?: (req: Request) => void | Promise<void>;
  /** Used with `circuit`. Connection-level only. */
  onCircuitClose?: (req: Request) => void | Promise<void>;
};

/**
 * ffetch client options accepted by fmodata.
 *
 * ffetch 5 moved dedupe and circuit breaking into plugins. fmodata still accepts the
 * ffetch 4 options and translates them into plugins, so existing configs keep working.
 */
export type FFetchOptions = Omit<CoreFFetchOptions, "hooks"> & {
  hooks?: FFetchHooks;
  /** Share one transport request between identical concurrent requests. Can be set per request. */
  dedupe?: boolean;
  /** Custom dedupe key. Return `undefined` to skip dedupe for a request. Can be set per request. */
  dedupeHashFn?: (params: DedupeHashParams) => string | undefined;
  /** Client-level only. */
  dedupeTTL?: number;
  /** Client-level only. */
  dedupeSweepInterval?: number;
  /**
   * Client-level only. Keeps ffetch 4 behavior: the 5xx/429 response that trips the circuit
   * is still returned (so FileMaker errors such as `SchemaLockedError` are reported), and only
   * later requests fail with `CircuitOpenError`. ffetch 5's `circuitPlugin` rejects the tripping
   * request with `CircuitOpenError` instead.
   */
  circuit?: { threshold: number; reset: number };
};

/** Per-request ffetch options. Plugins can only be installed on the connection. */
export type FFetchRequestOptions = Omit<FFetchOptions, "plugins">;

// ffetch's default key ignores headers, but OData serves multiple representations at the same URL.
const odataDedupeKey = ({ method, url, body, headers }: DedupeHashParams): string | undefined => {
  // Only share requests whose bodies can be compared without reading a stream or binary data.
  if (body != null && typeof body !== "string") {
    return undefined;
  }
  const requestHeaders = new Headers(headers);
  return JSON.stringify([method, url, body, requestHeaders.get("Accept"), requestHeaders.get("Prefer")]);
};

/** Translates fmodata's ffetch options into ffetch 5 client options. */
export function toCoreFFetchOptions(options: FFetchOptions | undefined): CoreFFetchOptions {
  const {
    dedupe,
    dedupeHashFn,
    dedupeTTL,
    dedupeSweepInterval,
    circuit,
    hooks,
    plugins = [],
    ...coreOptions
  } = options ?? {};
  const { onCircuitOpen, onCircuitClose, ...coreHooks } = hooks ?? {};

  // Installed on every client so `dedupe` can still be switched on per request.
  const legacyPlugins: ClientPlugin[] = [
    dedupePlugin({
      ttl: dedupeTTL,
      sweepInterval: dedupeSweepInterval,
      hashFn: (params) => {
        const init = params.requestInit as Pick<FFetchOptions, "dedupe" | "dedupeHashFn"> | undefined;
        if (!(init?.dedupe ?? dedupe)) {
          return;
        }
        return (init?.dedupeHashFn ?? dedupeHashFn ?? odataDedupeKey)(params);
      },
    }),
  ];
  if (circuit) {
    // ffetch 4 semantics, which differ from ffetch 5's circuitPlugin. See legacyCircuitPlugin.
    legacyPlugins.push(legacyCircuitPlugin(circuit, { onCircuitOpen, onCircuitClose }));
  }

  return {
    retries: 0,
    ...coreOptions,
    ...(hooks ? { hooks: coreHooks } : {}),
    plugins: [...legacyPlugins, ...plugins],
  };
}
