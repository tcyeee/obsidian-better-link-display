import type { RequestUrlParam } from "obsidian";
import { logWarn } from "./log";

export const SITE_URL = "https://bookmarkify.viii.me";
export const FALLBACK_SITE_URL = "https://bookmarkify.tcyeee.top";

const RETRY_PRIMARY_MS = 10 * 60_000;
const FALLBACK_DELAY_MS = 4_000;
// Both hosts share the same per-token limit, including retries.
const MIN_REQUEST_INTERVAL_MS = 350;
const CODE_INVALID_TOKEN = 125;

type Send = (params: RequestUrlParam) => Promise<{ status: number; json: unknown }>;

interface Payload {
	code?: unknown;
	ok?: unknown;
	data?: unknown;
}

type RequestOutcome =
	| { ok: true; payload: Payload }
	| { ok: false; failure: "auth" | "unreachable" | "server" | "timeout"; retry?: true };

/** Obsidian's requestUrl has no abort signal. Stop waiting without letting
 * a late reply change which host the next lookup prefers. */
async function until<T>(reply: Promise<T>, deadline: number): Promise<T | undefined> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<undefined>((resolve) => {
		timer = setTimeout(() => resolve(undefined), Math.max(0, deadline - Date.now()));
	});
	try {
		return await Promise.race([reply, timeout]);
	} finally {
		clearTimeout(timer);
	}
}

interface Reply {
	site: string;
	result: RequestOutcome;
}

// A slow scrape can still succeed after the other host has gone offline.
// Accept the first definitive answer, or wait for both hosts to fail.
async function definitive(reply: Promise<Reply>, other: Promise<Reply>): Promise<Reply> {
	const value = await reply;
	return value.result.ok || !value.result.retry ? value : other;
}

/** SiteLookup serialises calls from the editor, grid and token test. */
export class BookmarkifyClient {
	private retryPrimaryAt = 0;
	private lastRequestAt = -Infinity;

	constructor(private readonly send: Send) {}

	async siteInfo(url: string, token: string, deadline: number): Promise<RequestOutcome> {
		const usingFallback = Date.now() < this.retryPrimaryAt;
		const first = usingFallback ? FALLBACK_SITE_URL : SITE_URL;
		const second = usingFallback ? SITE_URL : FALLBACK_SITE_URL;
		const path = `/api/extension/site-info?url=${encodeURIComponent(url)}`;
		const attempt = async (site: string): Promise<Reply> => {
			this.lastRequestAt = Date.now();
			return { site, result: await this.request(site + path, token) };
		};

		if (!(await this.waitForSlot(deadline))) return { ok: false, failure: "timeout" };
		const original = attempt(first);
		const early = await until(original, Math.min(deadline, Date.now() + FALLBACK_DELAY_MS));
		if (early && (early.result.ok || !early.result.retry)) return early.result;

		if (!(await this.waitForSlot(deadline))) return { ok: false, failure: "timeout" };
		const alternate = attempt(second);
		const reply = await until(early ? alternate : Promise.race([
			definitive(original, alternate),
			definitive(alternate, original),
		]), deadline);
		if (!reply) return { ok: false, failure: "timeout" };

		if (reply.result.ok || reply.result.failure === "auth") {
			this.retryPrimaryAt = reply.site === SITE_URL ? 0 : Date.now() + RETRY_PRIMARY_MS;
		}
		return reply.result;
	}

	private async waitForSlot(deadline: number): Promise<boolean> {
		const earliest = this.lastRequestAt + MIN_REQUEST_INTERVAL_MS;
		if (earliest >= deadline) return false;
		const wait = earliest - Date.now();
		if (wait > 0) await new Promise<void>((resolve) => setTimeout(resolve, wait));
		return Date.now() < deadline;
	}

	private async request(endpoint: string, token: string): Promise<RequestOutcome> {
		let response;
		try {
			response = await this.send({
				url: endpoint,
				method: "GET",
				headers: { "X-Extension-Token": token },
				throw: false,
			});
		} catch {
			logWarn(`Could not reach ${new URL(endpoint).origin}`);
			return { ok: false, failure: "unreachable", retry: true };
		}

		// Check status before reading Obsidian's lazy JSON getter. Even a
		// non-JSON 401 or 429 must not send the same token to the other host.
		const { status } = response;
		if (status === 401 || status === 403) return { ok: false, failure: "auth" };
		if (status !== 200) {
			logWarn(`site-info at ${new URL(endpoint).origin} returned HTTP ${status}`);
			if (status === 404 || status === 408 || status >= 500)
				return { ok: false, failure: "server", retry: true };
			return { ok: false, failure: "server" };
		}

		let body: unknown;
		try {
			body = response.json;
		} catch {
			return { ok: false, failure: "server", retry: true };
		}
		if (!body || typeof body !== "object") return { ok: false, failure: "server", retry: true };
		const payload = body as Payload;
		if (payload.code === CODE_INVALID_TOKEN) return { ok: false, failure: "auth" };
		if (typeof payload.ok !== "boolean") return { ok: false, failure: "server", retry: true };
		// A valid service response is final, including rate limits and failures
		// to scrape the target page. Both hosts use the same backend.
		return { ok: true, payload };
	}
}
