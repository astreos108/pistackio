// OpenFactory's choices as Pi Roam's models. They cost nothing by use, and their chats keep their own context, so Pi
// Roam is told of a window it never fills: it must not shorten a conversation the agent itself remembers.

import type { ModelId } from "@earendil-works/pi-roam/v1/providers";
import { PROVIDER_TYPE } from "./contract.ts";

/** The definition of choice `id` (pi-ai's `Model`, plain JSON). */
export function definitionOf(id: string, name = id) {
	return {
		// The choices' ids, made by this plugin.
		id: id as ModelId,
		name,
		api: PROVIDER_TYPE,
		provider: PROVIDER_TYPE,
		baseUrl: "http://localhost:0",
		reasoning: false,
		input: ["text" as const],
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		contextWindow: 10_000_000,
		maxTokens: 128_000,
	};
}
