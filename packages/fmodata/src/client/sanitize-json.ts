import { ResponseParseError } from "../errors";

/** Repair FileMaker's bare null markers and raw control characters without changing string values. */
export function sanitizeFileMakerJson(text: string): string {
  let inString = false;
  let start = 0;
  let output = "";

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      inString = !inString;
    } else if (inString && char === "\\") {
      // Skip the escaped character so an escaped quote cannot end the string.
      i++;
    } else if (inString && text.charCodeAt(i) < 32) {
      output += `${text.slice(start, i)}\\u${text.charCodeAt(i).toString(16).padStart(4, "0")}`;
      start = i + 1;
    } else if (!inString && char === "?") {
      // Keep the existing single space before a replacement value.
      output += `${text.slice(start, i).trimEnd()} null`;
      start = i + 1;
    }
  }

  return start === 0 ? text : output + text.slice(start);
}

/**
 * Safely parses a Response body as JSON, handling FileMaker's invalid JSON responses.
 *
 * This function reads the response as text first, repairs FileMaker JSON,
 * and then parses the sanitized JSON. This approach handles the case where FileMaker
 * returns a Content-Type of application/json but the body contains invalid JSON.
 *
 * @param response - The fetch Response object
 * @returns Parsed JSON data
 * @throws ResponseParseError if the JSON is still invalid after sanitization (includes sanitized text for debugging)
 */
export async function safeJsonParse<T = unknown>(response: Response): Promise<T> {
  const text = await response.text();
  const sanitized = sanitizeFileMakerJson(text);
  try {
    return JSON.parse(sanitized) as T;
  } catch (err) {
    throw new ResponseParseError(
      response.url,
      `Failed to parse response as JSON: ${err instanceof Error ? err.message : "Unknown error"}`,
      {
        rawText: sanitized,
        cause: err instanceof Error ? err : undefined,
      },
    );
  }
}
