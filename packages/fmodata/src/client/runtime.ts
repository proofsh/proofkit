import type { InternalLogger } from "../logger";
import type { FMODataLayer, ODataConfig } from "../services";
import { extractConfigFromLayer } from "../services";

export interface ClientRuntime {
  config: ODataConfig;
  layer: FMODataLayer;
  logger: InternalLogger;
}

/**
 * Single boundary for synchronous extraction of config/logger from the DI layer.
 * Builder/manager constructors should call this once and pass runtime around.
 */
export function createClientRuntime(layer: FMODataLayer): ClientRuntime {
  const { config, logger } = extractConfigFromLayer(layer);
  return {
    layer,
    config,
    logger,
  };
}
