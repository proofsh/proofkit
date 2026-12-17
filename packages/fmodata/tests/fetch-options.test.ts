import { CircuitOpenError, TimeoutError } from "@fetchkit/ffetch";
import { circuitPlugin } from "@fetchkit/ffetch/plugins/circuit";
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

it("separates concurrent metadata requests by Accept and Prefer", async () => {
  const fetchHandler = vi.fn((input: RequestInfo | URL) => {
    const { headers } = new Request(input);
    if (headers.get("Accept") === "application/xml") {
      return Promise.resolve(new Response("<metadata/>", { headers: { "Content-Type": "application/xml" } }));
    }
    return Promise.resolve(Response.json({ Test: { reduced: headers.has("Prefer") } }));
  });
  const db = new FMServerConnection({ ...config, fetchClientOptions: { fetchHandler, dedupe: true } }).database(
    "Test.fmp12",
  );
  const results = await Promise.all([
    db.getMetadata({ format: "xml" }),
    db.getMetadata({ format: "json" }),
    db.getMetadata({ reduceAnnotations: true }),
    db.getMetadata({ format: "json" }),
  ]);
  expect(results).toEqual(["<metadata/>", { reduced: false }, { reduced: true }, { reduced: false }]);
  expect(fetchHandler).toHaveBeenCalledTimes(3);
});

it("respects a caller's dedupe key for otherwise identical requests", async () => {
  const fetchHandler = vi.fn(async () => Response.json({ Test: {} }));
  const dedupeHashFn = vi.fn(() => undefined);
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: { fetchHandler, dedupe: true, dedupeHashFn },
  }).database("Test.fmp12");
  await Promise.all([db.getMetadata(), db.getMetadata()]);
  expect(dedupeHashFn).toHaveBeenCalledTimes(2);
  expect(fetchHandler).toHaveBeenCalledTimes(2);
});

it("dedupes when enabled per request", async () => {
  const fetchHandler = vi.fn(async () => Response.json({ value: [] }));
  const db = new FMServerConnection({ ...config, fetchClientOptions: { fetchHandler } }).database("Test.fmp12");
  await Promise.all([db.from(contacts).list().execute(), db.from(contacts).list().execute()]);
  expect(fetchHandler).toHaveBeenCalledTimes(2);
  fetchHandler.mockClear();
  await Promise.all([
    db.from(contacts).list().execute({ dedupe: true }),
    db.from(contacts).list().execute({ dedupe: true }),
  ]);
  expect(fetchHandler).toHaveBeenCalledTimes(1);
});

it("calls legacy circuit hooks", async () => {
  const onCircuitOpen = vi.fn();
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: {
      fetchHandler: vi.fn().mockRejectedValue(new Error("Offline")),
      circuit: { threshold: 1, reset: 60_000 },
      hooks: { onCircuitOpen },
    },
  }).database("Test.fmp12");
  await db.from(contacts).list().execute();
  expect(onCircuitOpen).toHaveBeenCalledWith(expect.any(Request));
});

it("installs ffetch plugins", async () => {
  const handler = vi.fn().mockRejectedValue(new Error("Offline"));
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: { fetchHandler: handler, plugins: [circuitPlugin({ threshold: 1, reset: 60_000 })] },
  }).database("Test.fmp12");
  await db.from(contacts).list().execute();
  const second = await db.from(contacts).list().execute();
  expect(second.error).toBeInstanceOf(CircuitOpenError);
  expect(handler).toHaveBeenCalledTimes(1);
});

it.each([500, 429])("returns FileMaker errors from a %i that trips the legacy circuit", async (status) => {
  const handler = vi.fn(async () =>
    Response.json({ error: { code: "303", message: "Database schema is locked" } }, { status }),
  );
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: { fetchHandler: handler, circuit: { threshold: 1, reset: 60_000 } },
  }).database("Test.fmp12");
  const first = await db.from(contacts).list().execute();
  expect(first.error).toBeInstanceOf(SchemaLockedError);
  const second = await db.from(contacts).list().execute();
  expect(second.error).toBeInstanceOf(CircuitOpenError);
  expect(handler).toHaveBeenCalledTimes(1);
});

it("calls a blocked request's own onCircuitOpen hook", async () => {
  const connectionHook = vi.fn();
  const requestHook = vi.fn();
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: {
      fetchHandler: vi.fn().mockRejectedValue(new Error("Offline")),
      circuit: { threshold: 1, reset: 60_000 },
      hooks: { onCircuitOpen: connectionHook },
    },
  }).database("Test.fmp12");
  await db.from(contacts).list().execute();
  expect(connectionHook).toHaveBeenCalled();
  const connectionCalls = connectionHook.mock.calls.length;
  const blocked = await db
    .from(contacts)
    .list()
    .execute({ hooks: { onCircuitOpen: requestHook } });
  expect(blocked.error).toBeInstanceOf(CircuitOpenError);
  expect(requestHook).toHaveBeenCalledWith(expect.any(Request));
  expect(connectionHook).toHaveBeenCalledTimes(connectionCalls);
});

it("counts retried attempts toward the legacy circuit", async () => {
  const handler = vi.fn(async () => new Response(null, { status: 503 }));
  const db = new FMServerConnection({
    ...config,
    fetchClientOptions: { fetchHandler: handler, retries: 1, retryDelay: 0, circuit: { threshold: 2, reset: 60_000 } },
  }).database("Test.fmp12");
  const first = await db.from(contacts).list().execute();
  expect(first.error).not.toBeInstanceOf(CircuitOpenError);
  expect(handler).toHaveBeenCalledTimes(2);
  const second = await db.from(contacts).list().execute();
  expect(second.error).toBeInstanceOf(CircuitOpenError);
  expect(handler).toHaveBeenCalledTimes(2);
});
