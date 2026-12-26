import { strict as assert } from "node:assert";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { BookmarkifyClient, FALLBACK_SITE_URL, SITE_URL } from "./bookmarkify";

// Use the test process's global object so window timers follow Node's mock clock.
Object.assign(globalThis, { window: globalThis });

const page = "https://example.com/a?x=1&y=2";
const success = { status: 200, json: { ok: true, code: 0, data: { title: "Example" } } };

function lookup(client: BookmarkifyClient, budget = 10_000) {
	return client.siteInfo(page, "test-token", Date.now() + budget);
}

test("healthy primary handles the whole lookup without contacting the temporary site", async () => {
	const calls: unknown[] = [];
	const client = new BookmarkifyClient(async (params) => {
		calls.push(params);
		return success;
	});
	assert.deepEqual(await lookup(client), { ok: true, payload: success.json });
	assert.deepEqual(calls, [{
		url: `https://bookmarkify.viii.me/api/extension/site-info?url=${encodeURIComponent(page)}`,
		method: "GET", headers: { "X-Extension-Token": "test-token" }, throw: false,
	}]);
});

test("TLS failure switches hosts, respects spacing and retries primary on demand after 10 min", async (t) => {
	t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
	const calls: string[] = [];
	const client = new BookmarkifyClient(async ({ url }) => {
		calls.push(new URL(url).origin);
		if (calls.length === 1) throw new Error("TLS error");
		return success;
	});
	const first = lookup(client);
	await setImmediate();
	t.mock.timers.tick(349);
	assert.deepEqual(calls, [SITE_URL]);
	t.mock.timers.tick(1);
	assert.equal((await first).ok, true);
	const next = lookup(client);
	t.mock.timers.tick(350);
	assert.equal((await next).ok, true);
	t.mock.timers.tick(600_000 - 350);
	assert.deepEqual(calls, [SITE_URL, FALLBACK_SITE_URL, FALLBACK_SITE_URL]);
	assert.equal((await lookup(client)).ok, true);
	assert.equal(calls[3], SITE_URL);
});

test("a retired temporary host falls back to primary before the cooldown expires", async (t) => {
	t.mock.timers.enable({ apis: ["Date"] });
	const calls: string[] = [];
	const client = new BookmarkifyClient(async ({ url }) => {
		t.mock.timers.tick(500);
		calls.push(new URL(url).origin);
		if (calls.length === 1) return { status: 502, json: null };
		if (calls.length === 3) return { status: 200, get json(): never { throw new Error("HTML"); } };
		return success;
	});
	for (let i = 0; i < 3; i++) assert.equal((await lookup(client)).ok, true);
	assert.deepEqual(calls, [SITE_URL, FALLBACK_SITE_URL, FALLBACK_SITE_URL, SITE_URL, SITE_URL]);
});

test("auth, throttling and target-page errors never trigger a retry", async () => {
	for (const [status, code] of [[401, 0], [403, 0], [429, 0], [200, 125], [200, 107], [200, 304], [200, 307], [200, 308]]) {
		let calls = 0;
		const client = new BookmarkifyClient(async () => {
			calls++;
			return { status, get json() {
				if (status !== 200) throw new Error("not JSON");
				return { ok: false, code };
			} };
		});
		const result = await lookup(client);
		assert.equal(calls, 1);
		if (status === 200 && code !== 125) assert.equal(result.ok, true);
		else assert.deepEqual(result, { ok: false, failure: status === 429 ? "server" : "auth" });
	}
});

test("a stalled host leaves time for the alternate, and late replies cannot switch it back", async (t) => {
	t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
	const calls: string[] = [];
	let finish!: (response: typeof success) => void;
	const client = new BookmarkifyClient(async ({ url }) => {
		calls.push(new URL(url).origin);
		if (calls.length === 1) return new Promise<typeof success>((resolve) => { finish = resolve; });
		return success;
	});
	const result = lookup(client);
	await setImmediate();
	t.mock.timers.tick(4000);
	assert.equal((await result).ok, true);
	finish(success);
	await setImmediate();
	t.mock.timers.tick(350);
	await lookup(client);
	assert.deepEqual(calls, [SITE_URL, FALLBACK_SITE_URL, FALLBACK_SITE_URL]);
});

test("two failures stop after one retry, and a spent deadline sends no more requests", async (t) => {
	t.mock.timers.enable({ apis: ["Date"] });
	let calls = 0;
	const client = new BookmarkifyClient(async () => {
		calls++;
		t.mock.timers.tick(500);
		throw new Error("offline");
	});
	const result = await lookup(client);
	assert.equal(!result.ok && result.failure, "unreachable");
	assert.equal(calls, 2);
	const expired = await lookup(client, 0);
	assert.equal(!expired.ok && expired.failure, "timeout");
	assert.equal(calls, 2);
});

test("a slow primary can finish within the lookup deadline after the temporary site retires", async (t) => {
	t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
	const client = new BookmarkifyClient(async ({ url }) => {
		if (new URL(url).origin === FALLBACK_SITE_URL) throw new Error("retired");
		await new Promise<void>((resolve) => window.setTimeout(resolve, 5000));
		return success;
	});
	const result = lookup(client);
	await setImmediate();
	t.mock.timers.tick(4000);
	await setImmediate();
	t.mock.timers.tick(1000);
	assert.deepEqual(await result, { ok: true, payload: success.json });
});

test("two stalled requests share the remaining lookup deadline", async (t) => {
	t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
	let calls = 0;
	const client = new BookmarkifyClient(() => {
		calls++;
		return new Promise(() => {});
	});
	const result = lookup(client, 5000);
	await setImmediate();
	t.mock.timers.tick(4000);
	await setImmediate();
	t.mock.timers.tick(1000);
	assert.deepEqual(await result, { ok: false, failure: "timeout" });
	assert.equal(calls, 2);
});
