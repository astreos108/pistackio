// A request of Pi Roam's as a message to an OpenFactory chat. The chat a conversation belongs to is kept in the answers
// themselves (`responseId`), so a branch, an edit or a restart of Pi Roam never sends into the wrong chat.

import type { Message } from "@earendil-works/pi-roam/v1/worker";
import { PROVIDER_TYPE } from "./contract.ts";

/** One turn of an OpenFactory chat: the chat's id and the turn's number. */
export type Turn = { readonly chat: string; readonly turn: number };

/** What to send: the person's words, the turn to go on from, and what was said since that this chat hasn't seen. */
export type ToSend = {
	readonly prompt: string;
	/** When the person's message was sent: an answer already begun for it is taken up, never asked twice. */
	readonly at: number;
	readonly after?: Turn;
	/** Whether every word of it is a person's: only a person's `allow` allows anything. */
	readonly person: boolean;
	readonly before: string;
};

/** The most characters told of what came before; the newest are kept. */
const TOLD_MAX = 100_000;

/** `turn` as an answer carries it. */
export function markOf({ chat, turn }: Turn): string {
	return `${PROVIDER_TYPE}:${chat}:${turn}`;
}

/** The turn an answer carries (`undefined`: not one of ours). */
export function turnOf(mark: string | undefined): Turn | undefined {
	const found = new RegExp(`^${PROVIDER_TYPE}:([a-z0-9-]+):(\\d+)$`).exec(mark ?? "");
	return found === null ? undefined : { chat: found[1]!, turn: Number(found[2]) };
}

/**
 * What of `messages` is to be sent; `undefined` where no message of the person's waits for an answer. `fresh`: to a new
 * chat, with everything said before.
 */
export function toSend(messages: readonly Message[], fresh = false): ToSend | undefined {
	const last = fresh
		? -1
		: messages.findLastIndex((each) => each.role === "assistant" && turnOf(each.responseId) !== undefined);
	const from = messages[last];
	const after = from?.role === "assistant" ? turnOf(from.responseId) : undefined;
	const since = messages.slice(last + 1).filter(({ role }) => role === "user" || role === "assistant");
	const asked = since.slice(since.findLastIndex(({ role }) => role === "assistant") + 1);
	const prompt = asked.map(textOf).filter(Boolean).join("\n\n");
	if (prompt === "") return undefined;
	const told = since
		.slice(0, since.length - asked.length)
		.map((each) => ({ who: each.role === "user" ? "the person" : "the answer", text: textOf(each) }))
		.filter(({ text }) => text !== "")
		.map(({ who, text }) => `--- ${who} ---\n${text}`)
		.join("\n\n");
	return {
		prompt,
		at: asked[0]!.timestamp,
		person: asked.every((each) => SENDER.exec(wordsOf(each))?.[0].includes('kind="person"') === true),
		...(after === undefined ? {} : { after }),
		before: told.slice(-TOLD_MAX),
	};
}

/** The block Pi Roam starts each input with, saying who sent it. It is Pi Roam's own, not the person's words. */
const SENDER = /^\s*<sender\b[^>]*(?:\/>|>[\s\S]*?<\/sender>)\s*/;

/** A message's words without Pi Roam's note of who sent it. */
function textOf(message: Message): string {
	const words = wordsOf(message);
	return (message.role === "user" ? words.replace(SENDER, "") : words).trim();
}

/** A message's words as Pi Roam gives them: no thinking, no tool calls, no pictures. */
function wordsOf({ content }: Message): string {
	if (typeof content === "string") return content;
	return content.map((part) => (part.type === "text" ? part.text : "")).join("");
}
