// Finds OpenFactory on this computer and asks it things through the bridge (`bridge.ts`). Nothing here opens a sign-in.

import { execFile, spawn } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, dirname, isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";
import type { Answer } from "./answer.ts";
import { BRIDGE } from "./bridge.ts";
import { AGENTS_OFFERED, HELD_BACK, type Listed } from "./choices.ts";
import type { ToSend, Turn } from "./conversation.ts";

/** The folder that holds OpenFactory's package.json, for an install that isn't found by itself (this variable, or here). */
const OPENFACTORY_FOLDER = process.env.OPENFACTORY_PACKAGE ?? "";

/** Where tools live that an app started from the Dock doesn't have on its PATH. */
const PLACES = [
	join(homedir(), ".local", "bin"),
	"/opt/homebrew/bin",
	"/usr/local/bin",
	join(homedir(), ".npm-global", "bin"),
	join(homedir(), ".volta", "bin"),
	join(homedir(), ".bun", "bin"),
	// The Node this server runs on, for a tool that is a Node script.
	dirname(process.execPath),
];

/** How long listing the models may take. */
const LIST_MS = 90_000;

/** Where OpenFactory is, and the PATH to run it with. */
type Found = { readonly folder: string; readonly path: string };

let found: Promise<Found> | undefined;

/** Where OpenFactory is; looked for again after a failure. */
function openFactory(): Promise<Found> {
	found ??= find().catch((error: unknown) => {
		found = undefined;
		throw error;
	});
	return found;
}

async function find(): Promise<Found> {
	const shell = await shellPath();
	const folders = [
		...new Set(
			[...(process.env.PATH ?? "").split(delimiter), ...shell.split(delimiter), ...PLACES].filter(isAbsolute),
		),
	];
	const path = folders.join(delimiter);
	const candidates = [
		...(OPENFACTORY_FOLDER === "" ? [] : [async () => OPENFACTORY_FOLDER]),
		// The command is a link to the package's src/cli.mjs; else npm's own folder beside the bin folder.
		...folders.map((bin) => async () => dirname(dirname(await realpath(join(bin, "openfactory"))))),
		...folders.map((bin) => async () => join(dirname(bin), "lib", "node_modules", "@agentlylabs", "openfactory")),
	];
	for (const candidate of candidates) {
		try {
			const folder = await candidate();
			const about: unknown = JSON.parse(await readFile(join(folder, "package.json"), "utf8"));
			if (typeof about === "object" && about !== null && Reflect.get(about, "name") === "@agentlylabs/openfactory")
				return { folder, path };
		} catch {
			// Not there: the next place.
		}
	}
	throw new Error(
		"OpenFactory wasn't found on this computer. Set OPENFACTORY_PACKAGE to the folder that holds its package.json.",
	);
}

/** The PATH of the person's own shell ("" where it can't be read): an app from the Dock has a shorter one. */
function shellPath(): Promise<string> {
	const shell = process.env.SHELL;
	if (shell === undefined || !isAbsolute(shell)) return Promise.resolve("");
	return new Promise((resolve) => {
		const child = execFile(
			shell,
			["-ilc", 'printf "\\n<path>%s</path>\\n" "$PATH"'],
			{ timeout: 5_000, killSignal: "SIGKILL" },
			(_error, out) => resolve(/<path>(.*)<\/path>/.exec(out)?.[1] ?? ""),
		);
		child.stdin?.end();
	});
}

/** A line of the bridge's. */
type Said = {
	readonly failed?: string;
	readonly listed?: Listed;
	readonly needsWhole?: true;
	readonly turn?: Turn;
	readonly answer?: Answer;
	readonly ended?: boolean;
};

/** Asks the bridge `question`; its lines as they come. Stops the answer under way once `signal` aborts. */
async function* ask(question: object, signal?: AbortSignal): AsyncGenerator<Said> {
	const { folder, path } = await openFactory();
	const stopped = () => signal?.aborted === true;
	if (stopped()) return;
	const child = spawn(process.execPath, ["--input-type=module", "-e", BRIDGE], {
		cwd: homedir(),
		env: { ...process.env, PATH: path },
		stdio: ["pipe", "pipe", "pipe"],
	});
	let errors = "";
	child.stderr.on("data", (text: Buffer) => {
		errors = (errors + text.toString()).slice(-2000);
	});
	// A bridge that ended already takes no more; its end answers.
	child.stdin.on("error", () => {});
	const say = (value: object) => child.stdin.write(`${JSON.stringify(value)}\n`);
	const stop = () => say({ stop: true });
	signal?.addEventListener("abort", stop, { once: true });
	const failed = new Promise<never>((_, reject) => child.once("error", reject));
	failed.catch(() => {});
	say({ ...question, folder, agents: AGENTS_OFFERED, heldBack: HELD_BACK.source });
	let any = false;
	try {
		for await (const line of createInterface({ input: child.stdout })) {
			any = true;
			const said = JSON.parse(line) as Said;
			if (said.failed !== undefined) throw new Error(said.failed);
			yield said;
		}
		if (!any && !stopped()) throw new Error(errors.trim().split("\n").at(-1) || "OpenFactory gave no answer.");
	} finally {
		signal?.removeEventListener("abort", stop);
		child.stdin.end();
	}
}

/** OpenFactory's presets and its Codex and Claude accounts with their models. Sends no prompt. */
export async function list(): Promise<Listed> {
	for await (const said of ask({ kind: "list" }, AbortSignal.timeout(LIST_MS))) {
		if (said.listed !== undefined) return said.listed;
	}
	throw new Error("OpenFactory didn't list its models.");
}

/** Sends `message` to `choice` in folder `where`, going on with its chat; the answer as it grows. */
export async function* answers(
	choice: string,
	where: string,
	message: ToSend,
	/** The message with everything said before it, for a conversation whose chat can't go on. */
	whole: ToSend,
	signal: AbortSignal | undefined,
): AsyncGenerator<Pick<Said, "turn" | "answer" | "ended">> {
	let again: boolean | undefined;
	for await (const said of ask({ kind: "send", choice, where, ...message }, signal)) {
		if (said.needsWhole === true) again = true;
		else yield said;
	}
	if (again === true) yield* ask({ kind: "send", choice, where, ...whole, whole: true }, signal);
}
