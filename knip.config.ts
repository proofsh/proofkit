import type { KnipConfig } from "knip";

const config: KnipConfig = {
  ignoreBinaries: ["op", "vercel"],
  // Registry templates are copied into user apps; their imports resolve there, not here.
  ignore: ["packages/registry/templates/**"],
};

export default config;
