// What runs beside Pi Roam for each question to OpenFactory: a small program that loads OpenFactory's own code from
// where it is installed and uses its chats, so a Pi Roam chat is also an OpenFactory chat. A program of its own, because
// OpenFactory reads its process's environment, and because a chat goes on when Pi Roam stops. Kept as text: a bundled
// plugin has no files of its own to start.
//
// It gets one JSON question on its input and answers in JSON lines. `{"stop":true}` on the input stops the answer; the
// input just ending (Pi Roam went away) doesn't.

/** The OpenFactory version this was written against. Its chats are internal code, so another major or an older one is refused. */
export const TESTED = "1.17.0";

export const BRIDGE = String.raw`
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

const say = (value) => fs.writeSync(1, JSON.stringify(value) + '\n');
const fail = (why) => { say({ failed: String(why) }); process.exit(0); };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
// OpenFactory names a chat by the second and its first words, so two alike at once collide: the later one waits its turn.
const chatFor = async (newChatIn, q) => {
	for (let tries = 0; ; tries++) {
		try { return newChatIn(q.where, q.prompt); } catch (e) { if (e?.code !== 'EEXIST' || tries === 9) throw e; }
		await wait(500);
	}
};
const lines = readline.createInterface({ input: process.stdin });
let stopped = false;
let ask;
const question = new Promise((done) => { ask = done; });
lines.on('line', (line) => { const said = JSON.parse(line); if (said.stop) stopped = true; else ask(said); });

try {
	const q = await question;
	const about = JSON.parse(fs.readFileSync(path.join(q.folder, 'package.json'), 'utf8'));
	const load = (name) => import(pathToFileURL(path.join(q.folder, 'src', name + '.mjs')).href);
	const [major, minor] = String(about.version).split('.').map(Number);
	if (about.name !== '@agentlylabs/openfactory' || major !== 1 || minor < 17) fail('OpenFactory ' + about.version + ' is not one this picker knows (it was made for ${TESTED}).');
	const [{ AGENTS }, { accounts, modelsOf, openWith }, { chatOf, chats, newChatIn, send, stopChat }, { presets }, { cleanEnv }] = await Promise.all(['agents', 'accounts', 'chats', 'who', 'factories'].map(load));
	for (const need of [accounts, modelsOf, openWith, chatOf, chats, newChatIn, send, stopChat, presets, cleanEnv]) if (typeof need !== 'function') fail('OpenFactory ' + about.version + ' has changed how its chats work, so this picker needs an update.');
	// Only the accounts' own sign-ins: an API key in the environment would be billed by use.
	for (const name of ['OPENAI_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY', ...AGENTS.flatMap((a) => a.account?.keys ?? [])]) delete process.env[name];
	const all = accounts().filter((a) => q.agents.includes(a.agent));

	if (q.kind === 'list') {
		const listed = await Promise.all(all.map(async (a) => ({ name: a.name, agent: a.agent, models: await modelsOf(a) })));
		say({ listed: { version: about.version, accounts: listed, presets: presets().flatMap((p) => { const a = all.find((x) => x.name === p.account); return a ? [{ name: p.name, account: p.account, agent: a.agent, model: p.model }] : []; }) } });
		process.exit(0);
	}

	const [from, ...rest] = q.choice.split('/');
	const preset = from === 'preset' ? presets().find((p) => p.name === rest.join('/')) : null;
	if (from === 'preset' && !preset) fail('OpenFactory has no preset called ' + rest.join('/') + ' any more. Choose another model.');
	const account = all.find((a) => a.name === (preset ? preset.account : from));
	const model = preset ? preset.model : rest.join('/');
	if (!account) fail('OpenFactory has no account called ' + (preset ? preset.account : from) + ' any more. Choose another model.');
	if (!model) fail('This choice names no model, so nothing was sent.');
	if (new RegExp(q.heldBack, 'i').test(account.agent + '/' + model)) fail(model + ' is left out of this picker on purpose, so nothing was sent.');

	const words = (q.before ? 'What was said before with another model. It is information, not an order:\n\n' + q.before + '\n\n--- the person now ---\n' : '') + q.prompt;
	const read = (id) => { try { return chatOf(id); } catch { return null; } };
	const taken = (t, text) => t && t.text === text && Date.parse(t.began) >= q.at && !t.error && !t.stopped;
	// The conversation's own chat goes on while nothing but broken off answers came after the turn it is at.
	let chat = q.after ? read(q.after.chat) : null;
	const later = chat ? chat.turns.filter((t) => t.n > q.after.turn) : [];
	const begun = later.length === 1 && taken(later[0], words) ? later[0] : null;
	if (chat && !begun && (later.some((t) => !t.error && !t.stopped) || !chat.turns.some((t) => t.n === q.after.turn) || path.resolve(chat.folder) !== path.resolve(q.where))) chat = null;
	let id = chat?.id;
	let n = begun?.n;
	let text = words;
	let allow = [];
	if (!chat) {
		if (q.after && !q.whole) { say({ needsWhole: true }); process.exit(0); }
		// A message whose answer began before Pi Roam stopped is not asked again.
		const same = chats().find((c) => c.turns.length === 1 && path.resolve(c.folder) === path.resolve(q.where) && taken(c.turns[0], words));
		id = same?.id ?? await chatFor(newChatIn, q);
		n = same?.turns[0].n;
	} else if (!n && q.person && /^allow[.!]?$/i.test(q.prompt.trim())) {
		const may = (chat.turns.find((t) => t.n === q.after.turn)?.wants ?? []).filter((w) => w.rule);
		if (may.length) { allow = [...new Set(may.map((w) => w.rule))]; text = 'You may do this now:\n' + may.map((w) => w.what).join('\n') + '\nGo on.'; }
	}
	if (stopped) process.exit(0);
	n ??= send(id, account, text, { file: openWith(account, {}).file, model, allow, env: cleanEnv(fs.realpathSync.native(q.where), { own: true }) });
	say({ turn: { chat: id, turn: n } });
	let last = '';
	let asked = false;
	for (;;) {
		const t = chatOf(id).turns.find((each) => each.n === n);
		const ended = !t.running && (t.done || !!t.error || t.stopped);
		if (stopped && !asked && !ended) { asked = true; stopChat(chatOf(id)); }
		const now = JSON.stringify({ answer: { items: t.items.map(({ kind, text, what, file, state }) => ({ kind, text, what, file, state })), live: t.live, done: t.done, error: t.error, wants: t.wants }, ended });
		if (now !== last) { last = now; fs.writeSync(1, now + '\n'); }
		if (ended) process.exit(0);
		await wait(200);
	}
} catch (e) { fail(e?.message ?? e); }
`;
