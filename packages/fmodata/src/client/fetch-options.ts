import type { ClientPlugin, FFetchOptions as CoreFFetchOptions, Hooks as CoreHooks } from "@fetchkit/ffetch";
import { circuitPlugin } from "@fetchkit/ffetch/plugins/circuit";
import { type DedupeHashParams, dedupePlugin } from "@fetchkit/ffetch/plugins/dedupe";

export type { DedupeHashParams } from "@fetchkit/ffetch/plugins/dedupe";

/** ffetch hooks, plus the circuit callbacks ffetch 4 accepted in `hooks`. */
export type FFetchHooks = CoreHooks & {
  /** @deprecated Use `plugins: [circuitPlugin({ onCircuitOpen })]` from `@fetchkit/ffetch/plugins/circuit`. */
  onCircuitOpen?: (req: Request) => void | Promise<void>;
  /** @deprecated Use `plugins: [circuitPlugin({ onCircuitClose })]` from `@fetchkit/ffetch/plugins/circuit`. */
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
   * Client-level only.
   * @deprecated Use `plugins: [circuitPlugin({ threshold, reset })]` from `@fetchkit/ffetch/plugins/circuit`.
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
          return undefined;
        }
        return (init?.dedupeHashFn ?? dedupeHashFn ?? odataDedupeKey)(params);
      },
    }),
  ];
  if (circuit) {
    legacyPlugins.push(
      circuitPlugin({
        ...circuit,
        onCircuitOpen: onCircuitOpen && (({ request }) => onCircuitOpen(request)),
        onCircuitClose: onCircuitClose && (({ request }) => onCircuitClose(request)),
      }),
    );
  }

  return {
    retries: 0,
    ...coreOptions,
    ...(hooks ? { hooks: coreHooks } : {}),
    plugins: [...legacyPlugins, ...plugins],
  };
}
