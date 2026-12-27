// The limits in what each tool prints. Pure functions: a shape they don't know gives no limits, never a guess.

import type { Limit } from "./contract.ts";

/** The five hour window's title, the same for every account. */
export const FIVE_HOURS = "5 hours";

/** The weekly window's title. */
export const WEEK = "Week";

/** The limits in the text of `claude -p /usage`: "Current session: 12% used · resets 3:59pm (UTC)" and so on. */
export function claudeLimits(text: string): Limit[] {
	const lines = text.matchAll(
		/^\s*Current (session|week)(?: \(([^)]+)\))?: (\d+(?:\.\d+)?)% used(?:.*?resets ([^\n(]+))?/gim,
	);
	return [...lines].map(([, window, of, used, resets]) => ({
		title:
			window?.toLowerCase() === "session"
				? FIVE_HOURS
				: of === undefined || /^all/i.test(of)
					? WEEK
					: `${WEEK}, ${of}`,
		used: Number(used),
		...(resets === undefined ? {} : { resets: resets.trim() }),
	}));
}

/** The limits and the plan in Codex's answer to `account/rateLimits/read`. */
export function codexLimits(answer: unknown): { readonly plan: string | undefined; readonly limits: Limit[] } {
	const main = field(answer, "rateLimits");
	const limits: Limit[] = [];
	for (const window of [field(main, "primary"), field(main, "secondary")]) {
		const used = field(window, "usedPercent");
		if (typeof used !== "number") continue;
		const minutes = field(window, "windowDurationMins");
		const resetsAt = field(window, "resetsAt");
		limits.push({
			title: windowTitle(typeof minutes === "number" ? minutes : undefined),
			used,
			...(typeof resetsAt === "number" ? { resetsAt: resetsAt * 1000 } : {}),
		});
	}
	const plan = field(main, "planType");
	return { plan: typeof plan === "string" ? plan : undefined, limits };
}

/** The limits in `agy usage --json`: groups of models, each with a five hour and a weekly limit. */
export function antigravityLimits(answer: unknown): Limit[] {
	const groups = field(field(field(answer, "command"), "data"), "groups");
	if (!Array.isArray(groups)) return [];
	return groups.flatMap((group, at) => {
		const buckets = field(group, "buckets");
		const name = field(group, "name");
		if (!Array.isArray(buckets)) return [];
		return buckets.flatMap((bucket): Limit[] => {
			const left = field(bucket, "remaining_fraction");
			const window = field(bucket, "window");
			if (typeof left !== "number" || (window !== "5h" && window !== "weekly")) return [];
			const title = window === "5h" ? FIVE_HOURS : WEEK;
			const resetsAt = Date.parse(String(field(bucket, "reset_time")));
			return [
				{
					title: at === 0 ? title : `${title}, ${typeof name === "string" ? name : "other models"}`,
					used: Math.round((1 - left) * 100),
					...(resetsAt > 0 ? { resetsAt } : {}),
				},
			];
		});
	});
}

/** A window's title by its length. */
function windowTitle(minutes: number | undefined): string {
	if (minutes === undefined) return "Limit";
	if (minutes === 300) return FIVE_HOURS;
	if (minutes === 10_080) return WEEK;
	return minutes < 1440 ? `${Math.round(minutes / 60)} hours` : `${Math.round(minutes / 1440)} days`;
}

/** `value`'s own `name`, where it is an object. */
export function field(value: unknown, name: string): unknown {
	return typeof value === "object" && value !== null ? Reflect.get(value, name) : undefined;
}

/** `text` as JSON, `undefined` where it isn't. */
export function json(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}
