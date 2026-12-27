// What an account's line shows: its five hour and weekly limits, and its plan's name.

import type { Limit, ProviderName, Reading } from "./contract.ts";
import { FIVE_HOURS, WEEK } from "./parse-limits.ts";

/** How much is left, as the rings and numbers color it. */
export type Level = "good" | "half" | "low";

/** One ring and its number: the inner one is the shorter window. */
export type Ring = { readonly limit: Limit; readonly left: number; readonly level: Level };

/** The two limits a line shows. An account that gives neither of them shows the first it gave. */
export function headline(limits: readonly Limit[]): {
	readonly inner: Ring | undefined;
	readonly outer: Ring | undefined;
} {
	const inner = limits.find((limit) => limit.title === FIVE_HOURS);
	const outer = limits.find((limit) => limit.title === WEEK) ?? (inner === undefined ? limits[0] : undefined);
	return { inner: inner && ring(inner), outer: outer && ring(outer) };
}

/** What is left of `limit` in whole percent. */
export function leftOf(limit: Limit): number {
	return Math.max(0, Math.min(100, Math.round(100 - limit.used)));
}

/** The color step of `left` percent. */
export function levelOf(left: number): Level {
	return left <= 20 ? "low" : left < 50 ? "half" : "good";
}

/** The name a line gives an account: the product and, where its tool says, the plan ("Claude Max", "ChatGPT Plus"). */
export function planName(provider: ProviderName, name: string, plan: Reading["plan"]): string {
	if (plan === undefined || provider === "antigravity") return name;
	return `${name} ${plan.charAt(0).toUpperCase()}${plan.slice(1)}`;
}

/** What the panel holds of an account: the last reading worth showing, and why the newest try gave none, if it didn't. */
export type Shown = {
	readonly reading: Reading | undefined;
	readonly error: string | undefined;
	/** Failed calls in a row. */
	readonly misses: number;
};

/** A call's answer as the page has it: the server's reading, or why the call failed. */
type Answer = { readonly kind: "done"; readonly value: Reading } | { readonly kind: "failed"; readonly error: string };

/**
 * What to show after `answer`. A failed call says nothing about the account, so numbers already read stay, marked by the
 * error; so they do when the account's tool gave none this once.
 */
export function afterAnswer(before: Shown | undefined, answer: Answer): Shown {
	if (answer.kind === "failed")
		return { reading: before?.reading, error: answer.error, misses: (before?.misses ?? 0) + 1 };
	if (answer.value.state === "unread" && before?.reading?.state === "in")
		return { reading: before.reading, error: "unread", misses: 0 };
	return { reading: answer.value, error: undefined, misses: 0 };
}

function ring(limit: Limit): Ring {
	const left = leftOf(limit);
	return { limit, left, level: levelOf(left) };
}
