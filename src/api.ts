import { requestUrl } from "obsidian";
import { toInlineIcon } from "./favicon";
import { logWarn } from "./log";
import { BookmarkifyClient } from "./bookmarkify";

const client = new BookmarkifyClient(requestUrl);

export interface SiteInfo {
	title: string;
	favicon: string;
}

/** Distinguish a failed lookup from an unreachable service or a rejected token. */
export type FetchFailure = "auth" | "unresolved" | "unreachable" | "server" | "timeout";

export type FetchResult =
	| { ok: true; info: SiteInfo }
	| { ok: false; failure: FetchFailure };

export type VerifyResult =
	| { ok: true }
	| { ok: false; failure: Exclude<FetchFailure, "unresolved"> };

/** A stable, cheap page to ask about when all we want to know is "does the token work?". */
const PROBE_URL = "https://example.com";

function isSiteInfo(value: unknown): value is {
	title: string;
	favicon?: string | null;
	logo?: string | null;
	appName?: string | null;
} {
	if (!value || typeof value !== "object") return false;
	const candidate = value as Partial<SiteInfo> & { logo?: unknown; appName?: unknown };
	return typeof candidate.title === "string" &&
		(candidate.favicon == null || typeof candidate.favicon === "string") &&
		(candidate.logo == null || typeof candidate.logo === "string") &&
		(candidate.appName == null || typeof candidate.appName === "string");
}

export async function fetchSiteInfo(url: string, token: string, deadline: number): Promise<FetchResult> {
	const outcome = await client.siteInfo(url, token, deadline);
	if (!outcome.ok) return outcome;

	const { payload } = outcome;
	if (payload.ok === true && isSiteInfo(payload.data)) {
		const favicon = await toInlineIcon(payload.data.favicon ?? "");
		if (!favicon) logWarn(`site-info resolved ${url} but produced no usable favicon`);
		return { ok: true, info: { title: payload.data.title, favicon } };
	}

	// The service answered, but could not read the page behind the URL.
	logWarn(`site-info could not resolve ${url}`, payload);
	return { ok: false, failure: "unresolved" };
}

export interface SiteAppInfo {
	/** Short app/site name (`appName`, server-side falls back to `title` if the page has no manifest `short_name`). */
	appName: string;
	/**
	 * The service's short-lived signed CDN link to the **big** icon (`logo`,
	 * falling back to `favicon`), undownloaded — "" if it has neither.
	 *
	 * `logo` and `favicon` are the service's two separate icon scenarios, not
	 * two sizes of one image (see API.md): `favicon` is favicon-first and
	 * `logo` is brand-logo-first, each falling back to the other server-side.
	 * A tile draws its icon far larger than an inline bookmark does, so it must
	 * ask for `logo` — taking `favicon` here is how a tile ends up showing a
	 * 16px favicon scaled up to 40px.
	 */
	iconSrc: string;
}

export type FetchAppInfoResult =
	| { ok: true; info: SiteAppInfo }
	| { ok: false; failure: FetchFailure };

/**
 * Same request as {@link fetchSiteInfo}, but for the big-icon/app-name scenario
 * (`logo` + `appName` rather than `favicon` + `title`), and stopping short of
 * downloading and re-encoding the icon — a caller that may already have that
 * domain's icon cached on disk needs to decide *before* spending a download on
 * it, which {@link fetchSiteInfo} (committed to always inlining one) does not
 * allow.
 */
export async function fetchSiteAppInfo(url: string, token: string, deadline: number): Promise<FetchAppInfoResult> {
	const outcome = await client.siteInfo(url, token, deadline);
	if (!outcome.ok) return outcome;

	const { payload } = outcome;
	if (payload.ok === true && isSiteInfo(payload.data)) {
		return {
			ok: true,
			info: {
				appName: payload.data.appName || payload.data.title,
				// `||`, not `??`: the service documents these as nullable, but an
				// empty string is the same "it has none" and must fall through to
				// the other field rather than count as an answer.
				iconSrc: payload.data.logo || payload.data.favicon || "",
			},
		};
	}

	logWarn(`site-info could not resolve ${url}`, payload);
	return { ok: false, failure: "unresolved" };
}

/**
 * Check that a token is accepted, without caring what comes back. A page the
 * service cannot resolve still proves the credential is good, so anything short
 * of an authentication or transport failure counts as a pass.
 */
export async function verifyToken(token: string, deadline: number): Promise<VerifyResult> {
	const outcome = await client.siteInfo(PROBE_URL, token, deadline);
	return outcome.ok ? { ok: true } : outcome;
}
