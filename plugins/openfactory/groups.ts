// The picker's lists: OpenFactory's presets, then each agent apart, or every model Pi Roam has.

import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import type { ModelInfo, ProviderRows } from "@earendil-works/pi-roam/v1/providers";
import { PRESET } from "./choices.ts";
import { PROVIDER_NAME } from "./contract.ts";

/** A model in the list, with the group it stands under. */
export type Listed = { readonly provider: ProviderRows["provider"]; readonly info: ModelInfo; readonly group: string };

/** The names of OpenFactory's groups, in the reader's words. */
export type GroupNames = {
	readonly presets: string;
	readonly codex: string;
	readonly claude: string;
	readonly antigravity: string;
};

/** Whether `rows` are OpenFactory's. */
export function isOpenFactory(rows: ProviderRows): boolean {
	return rows.providerName === PROVIDER_NAME;
}

/** The models to list: OpenFactory's (`all`: every provider's, OpenFactory's first), by group, each group's newest first. */
export function listed(models: readonly ProviderRows[], all: boolean, names: GroupNames): Listed[] {
	const own = models
		.filter(isOpenFactory)
		.flatMap(({ provider, models: infos }) =>
			infos
				.map((info) => ({ provider, info, group: groupOf(info.model, names) }))
				.toSorted((a, b) => rank(a, names) - rank(b, names) || newestFirst(a.info.name, b.info.name)),
		);
	if (!all) return own;
	return [
		...own,
		...models
			.filter((rows) => !isOpenFactory(rows))
			.flatMap(({ provider, name, models: infos }) => infos.map((info) => ({ provider, info, group: name }))),
	];
}

/** The model `choice` names among `models` (`undefined`: not offered). */
export function chosenOf(
	models: readonly ProviderRows[],
	choice: ModelChoice | null,
	names: GroupNames,
): Listed | undefined {
	return listed(models, true, names).find(
		({ provider, info }) => provider === choice?.provider && info.model === choice.model,
	);
}

/** Whether the words typed are all in the model's name, id or group. */
export function matches({ info, group }: Listed, query: string): boolean {
	const text = `${info.name} ${info.model} ${group}`.toLowerCase();
	return query
		.toLowerCase()
		.split(/\s+/)
		.every((word) => text.includes(word));
}

/** The group of OpenFactory's choice `id`: a second account of an agent stands under its own name. */
function groupOf(id: string, names: GroupNames): string {
	const from = id.slice(0, id.indexOf("/"));
	return from === PRESET
		? names.presets
		: from === "codex"
			? names.codex
			: from === "claude-code"
				? names.claude
				: from === "antigravity"
					? names.antigravity
					: from;
}

/** A group's place: presets, Codex, Claude, Antigravity, then the other accounts. */
function rank({ group }: Listed, { presets, codex, claude, antigravity }: GroupNames): number {
	const at = [presets, codex, claude, antigravity].indexOf(group);
	return at === -1 ? 4 : at;
}

/** "GPT-6.3 Astra" before "GPT-6.1 Sol": by the number in the name, highest first, then by name. */
function newestFirst(a: string, b: string): number {
	const number = (name: string) => Number(/\d+(?:\.\d+)?/.exec(name)?.[0] ?? 0);
	return number(b) - number(a) || a.localeCompare(b);
}
