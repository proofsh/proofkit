import type { ApiApp } from "@proofkit/typegen/webui-server";
import { hc } from "hono/client";
import type { SingleConfig } from "./config-utils";

// Create typed client using the server app type
// This gives us full type inference from the server routes
// Use credentials: "omit" to prevent browser from sending cookies
// This avoids 431 errors when user has many cookies from other localhost apps
export const client = hc<ApiApp>("/", {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, credentials: "omit" }),
});

export async function getConfig() {
  const res = await client.api.config.$get();
  if (!res.ok) {
    throw new Error(`Failed to fetch config: ${res.statusText}`);
  }
  const data = await res.json();
  return data;
}

export async function saveConfig(config: SingleConfig[], postGenerateCommand?: string) {
  const res = await client.api.config.$post({
    json: { config, postGenerateCommand },
  });
  if (!res.ok) {
    const errorData = (await res.json().catch(() => ({}))) as {
      success: boolean;
      error?: string;
      issues?: { path: (string | number)[]; message: string }[];
    };
    throw new Error(
      errorData.error ||
        (errorData.issues && errorData.issues.length > 0
          ? errorData.issues
              .map(
                (issue: { path: (string | number)[]; message: string }) => `${issue.path.join(".")}: ${issue.message}`,
              )
              .join("; ")
          : "Failed to save config"),
    );
  }
  const data = await res.json();
  // Validate response
  return data;
}
