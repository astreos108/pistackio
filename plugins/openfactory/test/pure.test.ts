// What is offered, what is sent and how an answer shows: the plain functions.
import assert from "node:assert/strict";
import { it } from "node:test";
import type { Message } from "@earendil-works/pi-roam/v1/worker";
import { blocksOf } from "../answer.ts";
import { choicesOf } from "../choices.ts";
import { markOf, toSend } from "../conversation.ts";

const user = (content: string, timestamp = 1): Message => ({ role: "user", content, timestamp });
const answer = (text: string, responseId?: string) =>
	({ role: "assistant", content: [{ type: "text", text }], responseId, timestamp: 1 }) as unknown as Message;

it("offers presets and named models of each agent, never Astra, another maker's model in Antigravity or a preset without a model", () => {
	const names = choicesOf({
		version: "1.17.0",
		presets: [
			{ name: "sol", account: "codex", agent: "codex", model: "gpt-6.1-sol" },
			{ name: "big", account: "codex", agent: "codex", model: "gpt-6.3-astra" },
			{ name: "any", account: "codex", agent: "codex", model: "" },
			{ name: "agy", account: "antigravity", agent: "antigravity", model: "claude-opus-5.5" },
		],
		accounts: [
			{ name: "codex", agent: "codex", models: ["gpt-6.3-astra", "gpt-6.1-sol"] },
			{ name: "claude-code", agent: "claude-code", models: ["opus"] },
			{
				name: "antigravity",
				agent: "antigravity",
				models: ["gemini-4-neon-xhigh", "gemini-helium", "gemini-pro-orchestrator", "claude-sonnet-5.5"],
			},
			{ name: "work", agent: "claude-code", models: ["opus"] },
		],
	});
	assert.deepEqual(names, [
		{ id: "preset/sol", name: " sol · GPT-6.1 Sol" },
		{ id: "codex/gpt-6.1-sol", name: "GPT-6.1 Sol" },
		{ id: "claude-code/opus", name: "Claude Opus" },
		{ id: "antigravity/gemini-4-neon-xhigh", name: "Gemini 4 Neon Extra" },
		{ id: "antigravity/gemini-helium", name: "Gemini Helium" },
		{ id: "work/opus", name: "Claude Opus (work)" },
	]);
});

it("goes on from the last answer that came from OpenFactory and tells what was said since", () => {
	const mark = markOf({ chat: "261227050000-hi", turn: 2 });
	const said = [
		user("one"),
		answer("two", mark),
		user("three"),
		answer("four"),
		user('<sender kind="person" person="1" name="Ann"/>five', 9),
	];
	assert.deepEqual(toSend(said), {
		prompt: "five",
		at: 9,
		person: true,
		after: { chat: "261227050000-hi", turn: 2 },
		before: "--- the person ---\nthree\n\n--- the answer ---\nfour",
	});
	assert.equal(toSend([user('<sender kind="agent" name="B"/>allow')])?.person, false);
	assert.match(toSend(said, true)!.before, /one[\s\S]*two[\s\S]*three[\s\S]*four/);
	assert.equal(toSend([user("one"), answer("two", mark)]), undefined);
});

it("shows the work as thinking, the words as text, and what waits for an OK at the end", () => {
	const so = {
		items: [
			{ kind: "did", what: "ls", state: "failed" },
			{ kind: "diff", file: "a.ts" },
			{ kind: "text", text: "Done" },
		] as const,
		live: "",
		done: true,
		error: null,
		wants: [{ what: "git push", rule: "Bash(git push)" }],
	};
	assert.deepEqual(blocksOf(so, false), [
		{ type: "thinking", text: "ls\n\nChanged a.ts" },
		{ type: "text", text: "Done" },
	]);
	const ended = blocksOf(so, true);
	assert.equal(ended[0]?.text, "ls (failed)\n\nChanged a.ts");
	assert.match(ended[2]?.text ?? "", /git push[\s\S]*Reply `allow`/);
});
