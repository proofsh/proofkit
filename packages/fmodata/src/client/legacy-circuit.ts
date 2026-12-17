import type { ClientPlugin, PluginRequestContext } from "@fetchkit/ffetch";
import { CircuitOpenError } from "@fetchkit/ffetch";

type CircuitHook = (req: Request) => void | Promise<void>;

interface LegacyCircuitHooks {
  onCircuitClose?: CircuitHook;
  onCircuitOpen?: CircuitHook;
}

const isFailureStatus = (status: number) => status >= 500 || status === 429;

/**
 * The circuit breaker ffetch 4 ran for the `circuit` option.
 *
 * ffetch 5's `circuitPlugin` replaces the response that trips the circuit with a
 * `CircuitOpenError` and only calls the plugin's own hooks. ffetch 4 returned that
 * response, blocked only later requests, and let a request's own `hooks.onCircuitOpen`
 * handle the request it blocked. fmodata relies on the response to report FileMaker
 * errors (e.g. `SchemaLockedError`), so the legacy option keeps the ffetch 4 rules:
 *
 * - A failed attempt (thrown error or 5xx/429 response) counts once. A request that
 *   rejects counts once more.
 * - A request that resolves with a response resets the count and closes the circuit.
 * - Reaching the threshold blocks requests for `reset` ms and calls the
 *   connection's `onCircuitOpen` with the request that tripped it.
 * - A blocked request rejects with `CircuitOpenError` after calling its own
 *   `hooks.onCircuitOpen`, or the connection's when it has none.
 */
export function legacyCircuitPlugin(
  options: { threshold: number; reset: number },
  hooks: LegacyCircuitHooks,
): ClientPlugin {
  let failures = 0;
  let nextAttempt = 0;
  let isOpen = false;

  const onFailure = async (req: Request) => {
    failures++;
    if (failures >= options.threshold) {
      nextAttempt = Date.now() + options.reset;
      isOpen = true;
      await hooks.onCircuitOpen?.(req);
    }
  };

  const onSuccess = async (req: Request, response: Response) => {
    const wasOpen = isOpen;
    failures = 0;
    isOpen = false;
    if (wasOpen && !isFailureStatus(response.status)) {
      await hooks.onCircuitClose?.(req);
    }
  };

  // Records a retried attempt: the one that finished most recently.
  const recordRetriedAttempt = async (ctx: PluginRequestContext) => {
    const { lastResponse, lastError } = ctx.metadata.retry;
    if (lastResponse ? isFailureStatus(lastResponse.status) : lastError !== undefined) {
      await onFailure(ctx.request);
    }
  };

  return {
    name: "fmodata-legacy-circuit",
    order: 20,
    beforeAttempt: async (ctx, attempt) => {
      if (attempt > 1) {
        await recordRetriedAttempt(ctx);
      }
    },
    wrapDispatch: (next) => async (ctx) => {
      if (Date.now() < nextAttempt) {
        const requestHooks = (ctx.init as { hooks?: LegacyCircuitHooks }).hooks;
        await (requestHooks?.onCircuitOpen ?? hooks.onCircuitOpen)?.(ctx.request);
        throw new CircuitOpenError("Circuit is open");
      }
      let response: Response;
      try {
        response = await next(ctx);
      } catch (error) {
        // The final attempt failed, then the request did.
        if (ctx.metadata.retry.attempt > 0) {
          await onFailure(ctx.request);
        }
        await onFailure(ctx.request);
        throw error;
      }
      if (isFailureStatus(response.status)) {
        await onFailure(ctx.request);
      }
      await onSuccess(ctx.request, response);
      return response;
    },
  };
}
