// Asks each account's own command line tool what is left. Nothing here opens a tool's sign-in, sends a prompt or uses an
// API key: Claude Code prints its /usage, Codex answers its own app's question, and Antigravity is asked only when
// `ASK_ANTIGRAVITY` is on. Answers are kept a few minutes, so an open page never starts a tool again and again.

import { execFile } from "node:child_process";
import { access, constants } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { delimiter, dirname, isAbsolute, join } from "node:path";
import type { ProviderName, Reading } from "./contract.ts";
import { antigravityLimits, claudeLimits, codexLimits, field, json } from "./parse-limits.ts";

/** Whether the panel runs Google's own `agy usage`. Off: Antigravity's row says it isn't connected. */
export const ASK_ANTIGRAVITY: boolean = true;

/** How long an answer stands before the tool is asked again. */
const KEEP_MS = 3 * 60_000;

/** How long a tool may take. */
const WAIT_MS = 30_000;

type Said = Omit<Reading, "at">;

/** The last answer of each account, or the one on its way. */
const kept = new Map<ProviderName, { readonly at: number; readonly reading: Promise<Reading> }>();

/** What `provider` has left: the kept answer while it stands, unless `fresh` is asked. */
export function readLimits(provider: ProviderName, fresh: boolean, now = Date.now()): Promise<Reading> {
	const last = kept.get(provider);
	if (last !== undefined && now - last.at < (fresh ? 5_000 : KEEP_MS)) return last.reading;
	const reading = ASK[provider]()
		.catch((): Said => ({ state: "unread", limits: [] }))
		.then((said) => ({ ...said, at: Date.now() }));
	kept.set(provider, { at: now, reading });
	return reading;
}

const ASK: Readonly<Record<ProviderName, () => Promise<Said>>> = {
	claude: async () => {
		const file = await program("claude");
		if (file === undefined) return { state: "missing", limits: [] };
		const status = json((await run(file, ["auth", "status", "--json"])).out);
		if (field(status, "loggedIn") !== true) return { state: "out", limits: [] };
		const answer = json((await run(file, ["-p", "/usage", "--output-format", "json"])).out);
		const text = field(answer, "result");
		return said(claudeLimits(typeof text === "string" ? text : ""), field(status, "subscriptionType"));
	},
	codex: async () => {
		const file = await program("codex");
		if (file === undefined) return { state: "missing", limits: [] };
		if (!(await run(file, ["login", "status"])).ok) return { state: "out", limits: [] };
		const { plan, limits } = codexLimits(await askCodex(file));
		return said(limits, plan);
	},
	antigravity: async () => {
		if (!ASK_ANTIGRAVITY) return { state: "off", limits: [] };
		const file = await program("agy");
		if (file === undefined) return { state: "missing", limits: [] };
		if (!(await run(file, ["login", "--status"])).ok) return { state: "out", limits: [] };
		return said(antigravityLimits(json((await run(file, ["usage", "--json"])).out)), undefined);
	},
};

/** Signed in, with `limits`; none means the tool gave none this time, which is not zero. */
function said(limits: Reading["limits"], plan: unknown): Said {
	const named = typeof plan === "string" && plan !== "" ? { plan } : {};
	return { state: limits.length === 0 ? "unread" : "in", limits, ...named };
}

/** Where tools live that an app started from the Dock doesn't have on its PATH. */
const PLACES = [
	join(homedir(), ".local", "bin"),
	join(homedir(), ".claude", "local"),
	"/opt/homebrew/bin",
	"/usr/local/bin",
	join(homedir(), ".bun", "bin"),
	join(homedir(), ".npm-global", "bin"),
	join(homedir(), ".volta", "bin"),
	// Codex's own tool as the ChatGPT and Codex apps carry it.
	"/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin",
	"/Applications/Codex.app/Contents/Resources",
	// A tool that is a Node script finds the Node this server runs on.
	dirname(process.execPath),
];

/** The folders to look in: this process's own PATH first. */
const FOLDERS = [...new Set([...(process.env.PATH ?? "").split(delimiter).filter(isAbsolute), ...PLACES])];

/** Command `name`'s file, `undefined` where it isn't installed; what the person's own shell finds comes last. */
async function program(name: string): Promise<string | undefined> {
	for (const folder of FOLDERS) {
		const file = join(folder, name);
		if (await runs(file)) return file;
	}
	const shell = process.env.SHELL;
	if (shell === undefined || !isAbsolute(shell)) return undefined;
	const found = (await run(shell, ["-lc", `command -v ${name}`])).out.trim().split("\n").at(-1) ?? "";
	return isAbsolute(found) && (await runs(found)) ? found : undefined;
}

/** Whether `file` can be run. */
function runs(file: string): Promise<boolean> {
	return access(file, constants.X_OK).then(
		() => true,
		() => false,
	);
}

/** The environment a tool gets: its own sign-in only, so no API key is ever used in its place. */
function toolEnv(): NodeJS.ProcessEnv {
	const env: NodeJS.ProcessEnv = { ...process.env, PATH: FOLDERS.join(delimiter) };
	for (const name of [
		"ANTHROPIC_API_KEY",
		"ANTHROPIC_AUTH_TOKEN",
		"OPENAI_API_KEY",
		"CODEX_API_KEY",
		"GEMINI_API_KEY",
	])
		delete env[name];
	return env;
}

/** Runs `file` to its end in the temporary folder, so it reads no project. */
function run(file: string, args: readonly string[]): Promise<{ readonly ok: boolean; readonly out: string }> {
	return new Promise((resolve) => {
		const child = execFile(
			file,
			[...args],
			{ cwd: tmpdir(), env: toolEnv(), timeout: WAIT_MS, killSignal: "SIGKILL", maxBuffer: 1 << 22 },
			(error, out) => resolve({ ok: error === null, out }),
		);
		child.stdin?.end();
	});
}

/** Codex's answer to `account/rateLimits/read` over its app server; `undefined` where it gives none in time. */
function askCodex(file: string): Promise<unknown> {
	return new Promise((resolve) => {
		let answer: unknown;
		let rest = "";
		const child = execFile(
			file,
			["app-server"],
			{ cwd: tmpdir(), env: toolEnv(), timeout: WAIT_MS, killSignal: "SIGKILL", maxBuffer: 1 << 24 },
			() => resolve(answer),
		);
		const say = (message: object) => child.stdin?.write(`${JSON.stringify(message)}\n`);
		// A tool that ended already takes no more questions; its end answers.
		child.stdin?.on("error", () => {});
		child.stdout?.on("data", (text: string) => {
			const lines = `${rest}${text}`.split("\n");
			rest = lines.pop() ?? "";
			for (const line of lines.map(json)) {
				if (field(line, "id") === 1) {
					say({ method: "initialized" });
					say({ id: 2, method: "account/rateLimits/read" });
				}
				if (field(line, "id") === 2) {
					answer = field(line, "result");
					child.kill();
				}
			}
		});
		const clientInfo = { name: "pi_roam_limits", title: "Pi Roam limits", version: "1" };
		say({ id: 1, method: "initialize", params: { clientInfo } });
	});
}
