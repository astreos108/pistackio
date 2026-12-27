// What each tool prints, read into limits; a shape nobody knows gives none.
import assert from "node:assert/strict";
import { test } from "node:test";
import { afterAnswer, headline, levelOf, planName } from "../headline.ts";
import { antigravityLimits, claudeLimits, codexLimits } from "../parse-limits.ts";

test("Claude Code's /usage", () => {
	const text = [
		"You are currently using your subscription to power your Claude Code usage",
		"",
		"Current session: 12% used · resets 3:59pm (UTC)",
		"Current week (all models): 41.5% used · resets Dec 30, 9am (UTC)",
		"Current week (Sonnet only): 0% used",
	].join("\n");
	assert.deepEqual(claudeLimits(text), [
		{ title: "5 hours", used: 12, resets: "3:59pm" },
		{ title: "Week", used: 41.5, resets: "Dec 30, 9am" },
		{ title: "Week, Sonnet only", used: 0 },
	]);
	assert.deepEqual(claudeLimits("Estimated cost: $0.0000\nUsage: 0 input"), []);
});

test("Codex's rate limits", () => {
	const answer = {
		rateLimits: {
			planType: "plus",
			primary: { usedPercent: 30, windowDurationMins: 300, resetsAt: 1_800_000_000 },
			secondary: { usedPercent: 85, windowDurationMins: 10_080, resetsAt: null },
		},
	};
	assert.deepEqual(codexLimits(answer), {
		plan: "plus",
		limits: [
			{ title: "5 hours", used: 30, resetsAt: 1_800_000_000_000 },
			{ title: "Week", used: 85 },
		],
	});
	assert.deepEqual(codexLimits(undefined), { plan: undefined, limits: [] });
});

test("Antigravity's groups of models", () => {
	const buckets = [
		{ window: "5h", remaining_fraction: 0.75, reset_time: "2026-12-27T10:00:00Z" },
		{ window: "weekly", remaining_fraction: 0.5 },
		{ window: "monthly", remaining_fraction: 0.1 },
	];
	const answer = {
		command: {
			data: {
				groups: [
					{ name: "Gemini", buckets },
					{ name: "Others", buckets: [buckets[1]] },
				],
			},
		},
	};
	assert.deepEqual(antigravityLimits(answer), [
		{ title: "5 hours", used: 25, resetsAt: Date.parse("2026-12-27T10:00:00Z") },
		{ title: "Week", used: 50 },
		{ title: "Week, Others", used: 50 },
	]);
	assert.deepEqual(antigravityLimits({ error: "signed out" }), []);
});

test("An account's line", () => {
	const { inner, outer } = headline([
		{ title: "Week, Sonnet only", used: 0 },
		{ title: "Week", used: 72 },
		{ title: "5 hours", used: 87.6 },
	]);
	assert.deepEqual([inner?.left, inner?.level, outer?.left, outer?.level], [12, "low", 28, "half"]);
	assert.equal(headline([{ title: "30 days", used: 10 }]).outer?.left, 90);
	assert.deepEqual(headline([]), { inner: undefined, outer: undefined });
	assert.deepEqual([20, 21, 49, 50].map(levelOf), ["low", "half", "half", "good"]);
	assert.equal(planName("claude", "Claude", "max"), "Claude Max");
	assert.equal(planName("antigravity", "Antigravity", undefined), "Antigravity");
});

test("A failed call keeps the numbers already read", () => {
	const good = { state: "in" as const, limits: [{ title: "Week", used: 10 }], at: 1 };
	const read = afterAnswer(undefined, { kind: "done", value: good });
	const dropped = afterAnswer(read, { kind: "failed", error: "connection closed" });
	assert.deepEqual(dropped, { reading: good, error: "connection closed", misses: 1 });
	assert.equal(afterAnswer(dropped, { kind: "failed", error: "x" }).misses, 2);
	assert.equal(afterAnswer(dropped, { kind: "done", value: good }).error, undefined);
	assert.equal(afterAnswer(read, { kind: "done", value: { ...good, state: "unread", limits: [] } }).reading, good);
	assert.equal(
		afterAnswer(read, { kind: "done", value: { ...good, state: "out", limits: [] } }).reading?.state,
		"out",
	);
	assert.equal(afterAnswer(undefined, { kind: "failed", error: "x" }).reading, undefined);
});
