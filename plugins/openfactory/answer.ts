// An OpenFactory answer as it grows, as the blocks of a Pi Roam answer: its words as text, and what the agent did (files
// read and changed, commands run) as thinking, so the work shows without Pi Roam trying to run any of it.

/** One thing an agent said, did or changed, as OpenFactory's chats give it. */
export type Item =
	| { readonly kind: "text"; readonly text: string }
	| { readonly kind: "did"; readonly what: string; readonly state?: string }
	| { readonly kind: "diff"; readonly file: string; readonly state?: string };

/** An answer so far, as the bridge tells it. */
export type Answer = {
	readonly items: readonly Item[];
	readonly live: string;
	readonly done: boolean;
	readonly error: string | null;
	/** What the agent wanted to do and wasn't allowed to; `rule` where it can be allowed by itself. */
	readonly wants: readonly { readonly what: string; readonly rule: string | null }[];
};

/** A block of a Pi Roam answer. */
export type Block = { readonly type: "text" | "thinking"; readonly text: string };

/** `answer`'s blocks; the last ones, when `ended`, also say what failed and what the agent asks to be allowed. */
export function blocksOf(answer: Answer, ended: boolean): Block[] {
	const blocks: { type: Block["type"]; text: string }[] = [];
	for (const item of answer.items) {
		if (item.kind === "text") {
			if (item.text !== "") blocks.push({ type: "text", text: item.text });
			continue;
		}
		const did = item.kind === "diff" ? `Changed ${item.file}` : item.what;
		const line = ended && item.state === "failed" ? `${did} (failed)` : did;
		const last = blocks.at(-1);
		if (last?.type === "thinking") last.text += `\n\n${line}`;
		else blocks.push({ type: "thinking", text: line });
	}
	if (answer.live !== "") blocks.push({ type: "text", text: answer.live });
	if (ended && answer.wants.length > 0) blocks.push({ type: "text", text: asked(answer.wants) });
	return blocks;
}

/** What the agent wasn't allowed to do, and how to allow it. */
function asked(wants: Answer["wants"]): string {
	const list = (each: Answer["wants"]) => each.map(({ what }) => `\`\`\`\n${what}\n\`\`\``).join("\n");
	const can = wants.filter(({ rule }) => rule !== null);
	const cannot = wants.filter(({ rule }) => rule === null);
	return [
		...(can.length > 0
			? [`**It needs your OK for this:**\n${list(can)}\nReply \`allow\` to let it do exactly that.`]
			: []),
		...(cannot.length > 0
			? [`**It wasn't allowed to do this, and it can't be allowed from here:**\n${list(cannot)}`]
			: []),
	].join("\n\n");
}
