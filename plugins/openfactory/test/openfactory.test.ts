// The real OpenFactory 1.17.0 through the bridge, with stand-ins for the agents' commands.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { before, it } from "node:test";
import { fileURLToPath } from "node:url";
import type { Answer } from "../answer.ts";
import type { ToSend, Turn } from "../conversation.ts";

const root = realpathSync(mkdtempSync(join(tmpdir(), "openfactory-picker-")));
const where = join(root, "project");
const log = join(root, "log");
// Set before the module looks: where OpenFactory is, its own home folder, and keys that must never reach an agent.
Object.assign(process.env, {
	OPENFACTORY_PACKAGE: fileURLToPath(new URL("../../../node_modules/@agentlylabs/openfactory", import.meta.url)),
	OPENFACTORY_HOME: join(root, "home"),
	PATH: [fileURLToPath(new URL("./fake", import.meta.url)), process.env.PATH].join(delimiter),
	SHELL: "",
	FAKE_LOG: log,
	OPENAI_API_KEY: "secret",
	ANTHROPIC_API_KEY: "secret",
	GEMINI_API_KEY: "secret",
});
const { answers, list } = await import("../openfactory.ts");

before(() => {
	mkdirSync(where, { recursive: true });
	mkdirSync(join(root, "home", "presets"), { recursive: true });
	for (const [at, preset] of [
		{ name: "sol", account: "codex", model: "gpt-6.1-sol" },
		{ name: "big", account: "codex", model: "gpt-6.3-astra" },
	].entries())
		writeFileSync(join(root, "home", "presets", `${at}.json`), JSON.stringify(preset));
});

/** What the stand-ins were started with, the newest last. */
const runs = () =>
	readFileSync(log, "utf8")
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line) as { who: string; args: string[]; text: string; cwd: string; keys: string[] });

/** Sends `prompt` and waits for the end. */
async function say(choice: string, prompt: string, more: Partial<ToSend> = {}, signal?: AbortSignal) {
	const message = { prompt, at: Date.now(), before: "", person: true, ...more };
	let turn: Turn | undefined;
	let answer: Answer | undefined;
	let steps = 0;
	for await (const said of answers(choice, where, message, { ...message, before: "all of it" }, signal)) {
		turn = said.turn ?? turn;
		answer = said.answer ?? answer;
		steps++;
	}
	return { turn: turn!, answer: answer!, steps, at: message.at };
}

it("lists the presets and models", async () => {
	const { version, presets, accounts } = await list();
	assert.equal(version, "1.17.0");
	assert.deepEqual(presets.map(({ name }) => name).sort(), ["big", "sol"]);
	assert.deepEqual(accounts.find(({ name }) => name === "codex")?.models, [
		"gpt-6.1-sol",
		"gpt-6-luna",
		"gpt-6.3-astra",
	]);
	assert.deepEqual(accounts.find(({ name }) => name === "claude-code")?.models, ["opus", "sonnet", "haiku", "fable"]);
});

it("runs the preset's model in the chat's folder without any API key, and goes on in the same session", async () => {
	const first = await say("preset/sol", "hello");
	assert.equal(first.answer.items.at(-1)?.kind, "text");
	const run = runs().at(-1)!;
	assert.deepEqual([run.who, run.cwd, run.keys], ["codex", where, []]);
	assert.equal(run.args[run.args.indexOf("--model") + 1], "gpt-6.1-sol");
	const second = await say("codex/gpt-6-luna", "again", { after: first.turn });
	assert.deepEqual(second.turn, { chat: first.turn.chat, turn: 2 });
	assert.ok(runs().at(-1)!.args.includes("resume"));
	assert.equal(runs().at(-1)!.text, "again");
	// Another agent takes over in the same chat and is told what was said.
	const third = await say("claude-code/opus", "and you", { after: second.turn });
	assert.equal(third.turn.chat, first.turn.chat);
	assert.match(runs().at(-1)!.text, /hello[\s\S]*and you/);
	assert.ok(third.steps > 3, "its words come as they are written");
	// A branch from an older answer gets a chat of its own, told everything.
	const branch = await say("preset/sol", "instead", { after: first.turn });
	assert.notEqual(branch.turn.chat, first.turn.chat);
	assert.match(runs().at(-1)!.text, /all of it[\s\S]*instead/);
});

it("takes up an answer already begun for the same message instead of asking twice", async () => {
	const at = Date.now();
	const [, before] = [await say("preset/sol", "once only", { at }), runs().length];
	const again = await say("preset/sol", "once only", { at });
	assert.equal(runs().length, before);
	assert.equal(again.turn.turn, 1);
});

it("asks for an OK and gives exactly that one", async () => {
	const first = await say("claude-code/sonnet", "please push");
	assert.deepEqual(first.answer.wants, [{ what: "git push", rule: "Bash(git push)" }]);
	const other = await say("claude-code/sonnet", "please push");
	await say("claude-code/sonnet", "allow", { after: other.turn, person: false });
	assert.ok(!runs().at(-1)!.args.includes("--allowedTools"), "another agent's word allows nothing");
	await say("claude-code/sonnet", "allow", { after: first.turn });
	const { args, text } = runs().at(-1)!;
	assert.deepEqual(args.slice(args.indexOf("--allowedTools")), ["--allowedTools", "Bash(git push)"]);
	assert.match(text, /You may do this now:\ngit push/);
});

it("refuses Astra, a choice that is gone and a missing model, starting nothing", async () => {
	const before = runs().length;
	await assert.rejects(say("codex/gpt-6.3-astra", "hi"), /left out of this picker/);
	await assert.rejects(say("preset/big", "hi"), /left out of this picker/);
	await assert.rejects(say("preset/none", "hi"), /no preset called none/);
	await assert.rejects(say("codex/", "hi"), /names no model/);
	await assert.rejects(say("antigravity/claude-opus-5.5", "hi"), /left out of this picker/);
	assert.equal(runs().length, before);
});

it("says why an answer failed, and stops one that is stopped", async () => {
	assert.match((await say("preset/sol", "break")).answer.error ?? "", /usage limit/);
	const stop = new AbortController();
	setTimeout(() => stop.abort(), 1500);
	const began = Date.now();
	const stopped = await say("preset/sol", "slowly", {}, stop.signal);
	assert.equal(stopped.answer.error, "You stopped it");
	assert.ok(Date.now() - began < 15_000);
});

it("gives two chats that begin alike in the same second a chat each", async () => {
	const words = "Reply with only the word that I will tell you now:";
	const [one, two] = await Promise.all([
		say("codex/gpt-6-luna", `${words} ready`),
		say("claude-code/haiku", `${words} steady`),
	]);
	assert.notEqual(one.turn.chat, two.turn.chat);
	assert.match(JSON.stringify(one.answer.items), /Codex heard.*ready/);
	assert.match(JSON.stringify(two.answer.items), /Claude heard.*steady/);
});

it("chats with Antigravity in one conversation of its own, and says which command it skipped", async () => {
	const first = await say("antigravity/gemini-helium", "please push");
	const run = runs().at(-1)!;
	assert.deepEqual([run.who, run.cwd, run.keys], ["agy", where, []]);
	assert.equal(run.args[run.args.indexOf("--model") + 1], "gemini-helium");
	assert.ok(!run.args.some((each) => each.includes("skip-permissions")));
	assert.match(JSON.stringify(first.answer.items.at(-1)), /Antigravity heard: please push/);
	assert.match(JSON.stringify(first.answer.items), /git push.*failed/);
	await say("antigravity/gemini-helium", "again", { after: first.turn });
	assert.ok(runs().at(-1)!.args.includes("--conversation"));
	// What Codex is told of it, so models can change in the middle.
	await say("codex/gpt-6-luna", "and you", { after: { ...first.turn, turn: 2 } });
	assert.match(runs().at(-1)!.text, /Antigravity heard: again[\s\S]*and you/);
});
