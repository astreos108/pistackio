// A choice in the picker: an OpenFactory preset (`preset/sol`) or an account and a model (`codex/gpt-6.1-sol`,
// `claude-code/opus`). The model is always named: without one, Codex would use its own default.

/** An OpenFactory preset. */
export type Preset = {
	readonly name: string;
	readonly account: string;
	readonly agent: string;
	readonly model: string;
};

/** An account of OpenFactory's with the models it can chat with. */
export type Account = { readonly name: string; readonly agent: string; readonly models: readonly string[] };

/** What the bridge lists. */
export type Listed = {
	readonly version: string;
	readonly presets: readonly Preset[];
	readonly accounts: readonly Account[];
};

/**
 * What is left out, by `<agent>/<model>`: Astra, so a costly model is never one press away, and what isn't Google's own
 * in Antigravity. Google's answers on its forum name only Gemini models for use through other apps, and Claude is here
 * on its own account; the Orchestrator can hand work to Claude.
 */
export const HELD_BACK = /astra|^antigravity\/(?!gemini-(?!.*orchestrator))/i;

/**
 * The agents offered. For Antigravity, OpenFactory starts Google's own unchanged `agy`, which signs in itself: section 6 of
 * https://antigravity.google/terms permits that (read 2026-12-26). Never hand its sign-in to anything else.
 */
export const AGENTS_OFFERED = ["codex", "claude-code", "antigravity"] as const;

/** The presets' prefix in a choice's id. */
export const PRESET = "preset";

/** The picker's choices from what OpenFactory lists, presets first. */
export function choicesOf({ presets, accounts }: Listed): { readonly id: string; readonly name: string }[] {
	const offered = (agent: string, model: string) =>
		AGENTS_OFFERED.some((each) => each === agent) && model !== "" && !HELD_BACK.test(`${agent}/${model}`);
	return [
		...presets
			.filter(({ name, agent, model }) => offered(agent, model) && !HELD_BACK.test(name))
			// The space, which no page draws, puts presets first by name: Pi Roam starts a new chat on the first model where
			// no default is set, and that should be one the person made.
			.map(({ name, model }) => ({ id: `${PRESET}/${name}`, name: ` ${name} · ${modelName(model)}` })),
		...accounts.flatMap(({ name, agent, models }) =>
			models
				.filter((model) => offered(agent, model))
				.map((model) => ({
					id: `${name}/${model}`,
					// A second account of an agent has a name of its own: said, so the two are told apart.
					name: name === agent ? modelName(model) : `${modelName(model)} (${name})`,
				})),
		),
	];
}

/** A model's name as people write it: `gpt-6.1-sol` is "GPT-6.1 Sol", `opus` is "Claude Opus". */
export function modelName(model: string): string {
	const gpt = /^gpt-([\d.]+)(?:-(.+))?$/.exec(model);
	if (gpt !== null) return [`GPT-${gpt[1]}`, ...(gpt[2]?.split("-").map(capital) ?? [])].join(" ");
	// "gemini-4-neon-xhigh": Google calls that effort Extra.
	if (model.startsWith("gemini-"))
		return model
			.replace(/-xhigh$/, "-extra")
			.split("-")
			.map(capital)
			.join(" ");
	return /^(opus|sonnet|haiku|fable)$/.test(model) ? `Claude ${capital(model)}` : model;
}

/** `word` with a capital first. */
function capital(word: string): string {
	return word.slice(0, 1).toUpperCase() + word.slice(1);
}
