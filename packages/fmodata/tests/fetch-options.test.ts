import { CircuitOpenError, TimeoutError } from "@fetchkit/ffetch";
import { FMServerConnection, fmTableOccurrence, SchemaLockedError, textField } from "@proofkit/fmodata";
import { expect, it, vi } from "vitest";

const contacts = fmTableOccurrence("contacts", { name: textField() });
const config = { serverUrl: "https://example.invalid", auth: { username: "u", password: "p" } };

it("preserves raw tabs in list results", async () => {
  const fetchHandler = async () =>
    new Response('{"value":[{"name":"A\tB"}]}', {
      headers: { "content-type": "application/json" },
    });
  const db = new FMServerConnection({ ...config, fetchClientOptions: { fetchHandler } }).database("Test.fmp12");
  const result = await db.from(contacts).list().execute();
  expect(result.data).toMatchObject([{ name: "A\tB" }]);
});

it.each(["configured", "override"])("honors retries with handler mode %s", async (mode) => {
  const handler = vi
    .fn(async () => Response.json({ value: [] }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: { fetchHandler: mode === "configured" ? handler : vi.fn(), retries: 2, retryDelay: 0 },
  }).database("Test.fmp12");
  const result = await db
    .from(contacts)
    .list()
    .execute(mode === "override" ? { fetchHandler: handler } : {});
  expect(handler).toHaveBeenCalledTimes(3);
  expect(result.data).toEqual([]);
});

it.each(["configured", "override"])("retains circuit breaker state across requests (%s)", async (mode) => {
  const handler = vi.fn().mockRejectedValue(new Error("Offline"));
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: {
      fetchHandler: mode === "configured" ? handler : vi.fn(),
      circuit: { threshold: 1, reset: 60_000 },
    },
  }).database("Test.fmp12");
  const options = mode === "override" ? { fetchHandler: handler } : {};
  await db.from(contacts).list().execute(options);
  const second = await db.from(contacts).list().execute(options);
  expect(second.error).toBeInstanceOf(CircuitOpenError);
  expect(handler).toHaveBeenCalledTimes(1);
});

it("applies the configured timeout to the handler's request signal", async () => {
  const fetchHandler = (input: RequestInfo | URL) =>
    new Promise<Response>((resolve, reject) => {
      const { signal } = new Request(input);
      const fallback = setTimeout(() => resolve(Response.json({ value: [] })), 500);
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(fallback);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true },
      );
    });
  const db = new FMServerConnection({ ...config, fetchClientOptions: { fetchHandler, timeout: 10 } }).database(
    "Test.fmp12",
  );
  const result = await db.from(contacts).list().execute();
  expect(result.error).toBeInstanceOf(TimeoutError);
});

it("shares one transport request while letting both callers read the response", async () => {
  const fetchHandler = vi.fn(async () => Response.json({ value: [{ name: "Ada" }] }));
  const db = new FMServerConnection({ ...config, fetchClientOptions: { fetchHandler, dedupe: true } }).database(
    "Test.fmp12",
  );
  const results = await Promise.all([db.from(contacts).list().execute(), db.from(contacts).list().execute()]);
  expect(fetchHandler).toHaveBeenCalledTimes(1);
  for (const result of results) {
    expect(result.data).toMatchObject([{ name: "Ada" }]);
  }
});

it("preserves FileMaker errors with throwOnHttpError enabled", async () => {
  const fetchHandler = async () => Response.json({ error: { code: "303", message: "Schema locked" } }, { status: 400 });
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: { fetchHandler, throwOnHttpError: true },
  }).database("Test.fmp12");
  const result = await db.from(contacts).list().execute();
  expect(result.error).toBeInstanceOf(SchemaLockedError);
});
