// The provider Pi Roam's agent talks to: a request becomes a message to an OpenFactory chat, and that chat's answer the
// agent's answer. Pi Roam's own tools and prompt don't go along: Codex and Claude work with their own.

import type { Api, Model, Provider } from "@earendil-works/pi-roam/v1";
import {
	type AssistantMessage,
	type AssistantMessageEventStream,
	createAssistantMessageEventStream,
	type Message,
	type StreamOptions,
} from "@earendil-works/pi-roam/v1/worker";
import { type Block, blocksOf } from "./answer.ts";
import { DEVICE_ENV, PROVIDER_TYPE } from "./contract.ts";
import { markOf, toSend } from "./conversation.ts";
import { answers } from "./openfactory.ts";

/** Where the conversation of a request works: a machine (its thing's id) and a folder on it. */
export type Where = { readonly machine: string; readonly folder: string };

/**
 * A chat's turn, told before its request: `take` answers where the request with provider session `session` works, once
 * (`undefined`: not a chat's turn, such as a summary Pi Roam asks for on its own, which OpenFactory isn't asked).
 */
export type Turns = { take(session: string | undefined): { readonly where: Where | undefined } | undefined };

/** What is read of a request's options. */
type Options = Pick<StreamOptions, "sessionId" | "env" | "signal">;

/** The provider over `turns`. */
export function openFactoryProvider(turns: Turns): Provider {
	const stream = (model: Model<Api>, messages: readonly Message[], options: Options | undefined) => {
		const events = createAssistantMessageEventStream();
		const message: AssistantMessage = {
			role: "assistant",
			content: [],
			api: PROVIDER_TYPE,
			provider: model.provider,
			model: model.id,
			usage: {
				input: 0,
				output: 0,
				cacheRead: 0,
				cacheWrite: 0,
				totalTokens: 0,
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
			},
			stopReason: "stop",
			timestamp: Date.now(),
		};
		answerInto(events, message, model.id, messages, options, turns).catch((error: unknown) => {
			const aborted = options?.signal?.aborted === true;
			message.stopReason = aborted ? "aborted" : "error";
			message.errorMessage = aborted ? "Stopped" : unretried(error instanceof Error ? error.message : String(error));
			events.push({ type: "error", reason: message.stopReason, error: message });
		});
		return events;
	};
	return {
		id: PROVIDER_TYPE,
		name: "OpenFactory",
		auth: { apiKey: { name: "OpenFactory", resolve: async () => ({ auth: {} }) } },
		getModels: () => [],
		getAllModels: () => [],
		stream: (model, context, options) => stream(model, context.messages, options),
		streamSimple: (model, context, options) => stream(model, context.messages, options),
	};
}

/** Sends the request's message and writes the answer into `events` as it grows, ending them. */
async function answerInto(
	events: AssistantMessageEventStream,
	message: AssistantMessage,
	choice: string,
	messages: readonly Message[],
	options: Options | undefined,
	turns: Turns,
): Promise<void> {
	const turn = turns.take(options?.sessionId);
	if (turn === undefined)
		throw new Error(
			"Codex and Claude keep this chat's memory themselves, so there is nothing for Pi Roam to shorten.",
		);
	const { where } = turn;
	if (where === undefined) throw new Error("This chat has no folder yet. Choose a project or a folder for it first.");
	if (where.machine !== options?.env?.[DEVICE_ENV])
		throw new Error("OpenFactory works on this computer only. Choose a folder on it for this chat.");
	const next = toSend(messages);
	const whole = toSend(messages, true);
	if (next === undefined || whole === undefined) throw new Error("There is no message to send.");
	events.push({ type: "start", partial: message });
	const writer = new Writer(events, message);
	let error: string | null | undefined;
	for await (const said of answers(choice, where.folder, next, whole, options?.signal)) {
		if (said.turn !== undefined) message.responseId = markOf(said.turn);
		if (said.answer === undefined) continue;
		const ended = said.ended === true;
		writer.show(blocksOf(said.answer, ended));
		if (ended) error = said.answer.error;
	}
	writer.end();
	options?.signal?.throwIfAborted();
	if (error === undefined) throw new Error("OpenFactory stopped before the answer was complete.");
	if (error !== null) throw new Error(error);
	events.push({ type: "done", reason: "stop", message });
}

/** Writes an answer's blocks into its message, telling each growth. */
class Writer {
	readonly #events: AssistantMessageEventStream;
	readonly #message: AssistantMessage;
	/** Whether the last block is still open. */
	#open = false;

	constructor(events: AssistantMessageEventStream, message: AssistantMessage) {
		this.#events = events;
		this.#message = message;
	}

	/** Shows `blocks`, the whole answer so far. A block already told in other words is set right in place. */
	show(blocks: readonly Block[]): void {
		const { content } = this.#message;
		for (const [at, block] of blocks.entries()) {
			const had = content[at];
			if (had === undefined) {
				this.end();
				content.push(block.type === "text" ? { type: "text", text: "" } : { type: "thinking", thinking: "" });
				this.#open = true;
				this.#events.push({ type: `${block.type}_start`, contentIndex: at, partial: this.#message });
				this.#grow(at, block.text, "");
				continue;
			}
			const text = had.type === "text" ? had.text : had.type === "thinking" ? had.thinking : "";
			if (text !== block.text) this.#grow(at, block.text, text);
		}
	}

	/** Ends the block still open, if any. */
	end(): void {
		const at = this.#message.content.length - 1;
		const last = this.#message.content[at];
		if (!this.#open || last === undefined) return;
		this.#open = false;
		if (last.type === "text")
			this.#events.push({ type: "text_end", contentIndex: at, content: last.text, partial: this.#message });
		if (last.type === "thinking")
			this.#events.push({ type: "thinking_end", contentIndex: at, content: last.thinking, partial: this.#message });
	}

	/** Sets the block at `at` from `before` to `text`, telling what was added where it only grew and is still open. */
	#grow(at: number, text: string, before: string): void {
		const block = this.#message.content[at];
		if (block?.type === "text") block.text = text;
		if (block?.type === "thinking") block.thinking = text;
		const type = block?.type;
		if ((type !== "text" && type !== "thinking") || !text.startsWith(before) || text === before) return;
		if (!this.#open || at !== this.#message.content.length - 1) return;
		const delta = text.slice(before.length);
		this.#events.push({ type: `${type}_delta`, contentIndex: at, delta, partial: this.#message });
	}
}

/**
 * `why` so that Pi Roam doesn't send the message again by itself: each try would be a new run on the person's plan, and
 * may change files. Pi's retries skip an error that names billing.
 */
function unretried(why: string): string {
	return `${why} (Pi Roam didn't repeat it, to avoid billing your plan twice.)`;
}
