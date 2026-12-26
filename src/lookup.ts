import { fetchSiteAppInfo, fetchSiteInfo, SiteAppInfo, SiteInfo, verifyToken } from "./api";
import { logWarn } from "./log";
import { t } from "./i18n";

/** How long a link stays in its loading state before the attempt is abandoned. */
export const LOOKUP_TIMEOUT_MS = 10_000;

export interface LookupConfig {
	accessToken: string;
}

export type LookupFailure =
	| "unconfigured"
	| "auth"
	| "unresolved"
	| "unreachable"
	| "server"
	| "timeout";

export type LookupOutcome = { ok: true; info: SiteInfo } | { ok: false; reason: LookupFailure };

export type AppInfoOutcome =
	| { ok: true; info: SiteAppInfo }
	| { ok: false; reason: LookupFailure };

/**
 * These read very differently on purpose: "the service is down" and "the
 * service says this page doesn't resolve" need completely different actions
 * from the user, and a single generic message hides which one happened.
 * Shared between the editor's hover menu and the app-grid context menu —
 * both surface the same `LookupFailure` reasons to the user.
 */
export function lookupFailureMessage(reason: LookupFailure): string {
	switch (reason) {
		case "unconfigured":
			return t("failure.unconfigured");
		case "auth":
			return t("failure.auth");
		case "unreachable":
			return t("failure.unreachable");
		case "server":
			return t("failure.server");
		case "unresolved":
			return t("failure.unresolved");
		case "timeout":
			return t("failure.timeout", { seconds: LOOKUP_TIMEOUT_MS / 1000 });
	}
}

export type VerifyOutcome =
	| { ok: true }
	| { ok: false; reason: Exclude<LookupFailure, "unresolved"> };

export class SiteLookup {
	/** Serial tail: every request chains onto this so only one is in flight. */
	private queue: Promise<unknown> = Promise.resolve();

	constructor(private readonly getConfig: () => LookupConfig) {}

	/**
	 * Resolve a URL's title and icon, giving up after {@link LOOKUP_TIMEOUT_MS}.
	 * The timer starts here rather than when the request leaves the queue, so
	 * the caller's loading state can never outlast the promised ten seconds.
	 */
	async resolve(url: string): Promise<LookupOutcome> {
		const { accessToken } = this.getConfig();
		if (!accessToken) {
			logWarn(`lookup for ${url} skipped: no access token configured`);
			return { ok: false, reason: "unconfigured" };
		}

		const outcome = await this.withTimeout<LookupOutcome>((deadline) => this.request(url, deadline), {
			ok: false,
			reason: "timeout",
		});
		if (!outcome.ok && outcome.reason === "timeout")
			logWarn(`lookup for ${url} timed out after ${LOOKUP_TIMEOUT_MS}ms`);
		return outcome;
	}

	/**
	 * Same as {@link resolve}, but for a caller (the app-grid code block) that
	 * wants the app name and the big icon's raw signed-URL separately, so it
	 * can check its own icon cache before deciding whether to spend a download
	 * on it. Goes through the same queue, so a grid with many links can't burst
	 * past the service's rate limit either.
	 */
	async resolveAppInfo(url: string): Promise<AppInfoOutcome> {
		const { accessToken } = this.getConfig();
		if (!accessToken) {
			logWarn(`lookup for ${url} skipped: no access token configured`);
			return { ok: false, reason: "unconfigured" };
		}

		const outcome = await this.withTimeout<AppInfoOutcome>(
			async (deadline): Promise<AppInfoOutcome> => {
				const result = await fetchSiteAppInfo(url, accessToken, deadline);
				return result.ok
					? { ok: true, info: result.info }
					: { ok: false, reason: result.failure };
			},
			{ ok: false, reason: "timeout" }
		);
		if (!outcome.ok && outcome.reason === "timeout")
			logWarn(`lookup for ${url} timed out after ${LOOKUP_TIMEOUT_MS}ms`);
		return outcome;
	}

	/**
	 * Ask the service whether a token is accepted. Goes through the same queue as
	 * a real lookup so pressing Test while links are resolving cannot outrun the
	 * rate limit and fail for a reason that has nothing to do with the token.
	 */
	async verify(token: string): Promise<VerifyOutcome> {
		if (!token) return { ok: false, reason: "unconfigured" };

		const outcome = await this.withTimeout<VerifyOutcome>(async (deadline): Promise<VerifyOutcome> => {
			const result = await verifyToken(token, deadline);
			return result.ok ? { ok: true } : { ok: false, reason: result.failure };
		}, { ok: false, reason: "timeout" });
		if (!outcome.ok && outcome.reason === "timeout")
			logWarn(`token verification timed out after ${LOOKUP_TIMEOUT_MS}ms`);
		return outcome;
	}

	/** Run a queued task, resolving to `onTimeout` if it takes too long. */
	private async withTimeout<T>(task: (deadline: number) => Promise<T>, onTimeout: T): Promise<T> {
		const deadline = Date.now() + LOOKUP_TIMEOUT_MS;
		let timer = 0;
		const timeout = new Promise<T>((resolve) => {
			timer = window.setTimeout(() => resolve(onTimeout), LOOKUP_TIMEOUT_MS);
		});
		try {
			// A lookup that expired in the queue must not send a request later.
			const run = this.queue.then(() => Date.now() < deadline ? task(deadline) : onTimeout);
			this.queue = run.catch(() => undefined);
			return await Promise.race([run, timeout]);
		} finally {
			// A request that answered in 200ms must not leave a ten-second timer
			// behind it; those accumulate one per formatted link.
			window.clearTimeout(timer);
		}
	}

	private async request(url: string, deadline: number): Promise<LookupOutcome> {
		const { accessToken } = this.getConfig();
		const result = await fetchSiteInfo(url, accessToken, deadline);
		return result.ok
			? { ok: true, info: result.info }
			: { ok: false, reason: result.failure };
	}
}
