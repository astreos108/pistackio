// The sidebar: New and Search, then Pinned (projects and chats, told apart by their icons), then what other plugins add
// (AI bots go here), then Projects and Chats, and at its foot the limits and Archive. Pi Roam's own sections draw every
// row, over a model that gives each section only its share, so menus, drags, folds and marks stay Pi Roam's.

import { Button, IconButton } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { bool } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	AddThing,
	ChatBubbleIcon,
	EditSquareIcon,
	KeyboardArrowDownIcon,
	plugin,
	useLinks,
	useMessages,
	useMessageText,
	usePageSlot,
	useSelection,
} from "@earendil-works/pi-roam/v1/web";
import type {
	CodingRailSection,
	LevelModel,
	LevelThings,
	RailModel,
	RailRow,
} from "@earendil-works/pi-roam/v1/web/coding";
import { type ReactNode, useId, useMemo, useState } from "react";
import { PinnedProjects } from "./contract.ts";
import { LimitsPanel } from "./limits-panel.tsx";
import { messages } from "./messages.ts";
import styles from "./rail.module.css";

const PINNED = "pi.coding.pinned-section";
const PLACES = "pi.coding.places";
const ARCHIVE = "pi.coding.archive-section";

/** Whether a section is folded, per section, kept on this device. */
const Folded = plugin("pistackio.sidebar").pageSlot("section-folded", {
	initial: false,
	stored: { version: 1, schema: bool() },
});

/** The sidebar over Pi Roam's own rail model (see the file's head). */
export function Rail({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const { root, sections } = model;
	const pinned = usePinnedProjects(root);
	const models = useSectionModels(model, pinned);
	const own = (part: string) => sections.find((section) => section.part === part)?.component;
	const Pins = own(PINNED);
	const Places = own(PLACES);
	const Archive = own(ARCHIVE);
	const others = sections.filter(
		({ part, slot }) => slot === "body" && part !== PINNED && part !== PLACES && part !== ARCHIVE,
	);
	return (
		<nav aria-label={t("rail")} className={styles.rail} data-coding-rail={root} data-look-rail="">
			<div className={styles.top} data-coding-rail-actions="">
				<NewChat model={model} />
				{sections.map(({ part, slot, component: Section }) =>
					slot === "header" ? <Section key={part} model={model} root={root} /> : null,
				)}
			</div>
			<div className={styles.browse} data-coding-browse="">
				<Section name="pinned" title={t("pinned")}>
					{Places !== undefined && pinned.length > 0 ? <Places model={models.pinned} root={root} /> : null}
					{Pins === undefined ? null : <Pins model={models.pinnedChats} root={root} />}
					<p className={styles.hint} data-look-hint="">
						{t("pinnedHint")}
					</p>
				</Section>
				{others.map((section) => (
					<OtherSection key={section.part} model={model} section={section} />
				))}
				{Places === undefined ? null : (
					<>
						<Section action={<NewProject model={model} />} name="projects" title={t("projects")}>
							<Places model={models.projects} root={root} />
						</Section>
						<Section name="chats" title={t("chats")}>
							<Places model={models.chats} root={root} />
						</Section>
					</>
				)}
			</div>
			<div className={styles.foot} data-look-foot="">
				<LimitsPanel />
				{Archive === undefined ? null : (
					<div className={styles.archive}>
						<Archive model={model} root={root} />
					</div>
				)}
			</div>
		</nav>
	);
}

/** A section under a heading that folds it; folded, what it holds is let go. */
function Section({
	name,
	title,
	action,
	children,
}: {
	readonly name: string;
	readonly title: string;
	readonly action?: ReactNode;
	readonly children: ReactNode;
}) {
	const label = useId();
	const [folded, setFolded] = usePageSlot(Folded, name);
	return (
		<section aria-labelledby={label} className={styles.section} data-look-section={name}>
			<div className={styles.heading}>
				<button
					aria-expanded={!folded}
					className={styles.fold}
					id={label}
					onClick={() => setFolded(!folded)}
					type="button"
				>
					{title}
					<KeyboardArrowDownIcon />
				</button>
				{action}
			</div>
			{folded ? null : children}
		</section>
	);
}

/** A section another plugin adds, under its own heading. */
function OtherSection({ section, model }: { readonly section: CodingRailSection; readonly model: RailModel }) {
	const text = useMessageText();
	const { component: Body, part, title } = section;
	const body = <Body model={model} root={model.root} />;
	return title === undefined ? (
		<section className={styles.section} data-coding-section={part}>
			{body}
		</section>
	) : (
		<Section name={part} title={text(title)}>
			{body}
		</Section>
	);
}

/** New chat, and beside it the sheet that adds anything else. */
function NewChat({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const [adding, setAdding] = useState(false);
	const facts = model.source.useFacts(model.root);
	const makes = facts.kind === "ready" ? facts.value.makes : [];
	if (makes.length === 0) return null;
	return (
		<div className={styles.newRow}>
			{makes.includes(SessionWorkspace.name) ? (
				<Button
					className={styles.new}
					data-coding-new=""
					hierarchy="tertiary"
					iconStart={<EditSquareIcon />}
					onClick={() => links.open({ kind: "workspace", workspace: model.root }, startPiece(model.root))}
				>
					{t("new")}
				</Button>
			) : null}
			<IconButton
				aria-label={t("newMore")}
				className={styles.quietButton}
				data-look-add=""
				density="compact"
				hierarchy="tertiary"
				onClick={() => setAdding(true)}
				title={t("newMore")}
			>
				<AddIcon />
			</IconButton>
			{adding ? (
				<AddThing onAdded={() => setAdding(false)} onClose={() => setAdding(false)} opens workspace={model.root} />
			) : null}
		</div>
	);
}

/** The coding app's start screen for `place`, as its address names it. */
export function startPiece(place: WorkspaceId) {
	return { kind: "piece", piece: ["~new", place] } as const;
}

/** The + beside Projects, where the reader may make one. */
function NewProject({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const [adding, setAdding] = useState(false);
	const facts = model.source.useFacts(model.root);
	if (facts.kind !== "ready" || !facts.value.makes.includes(Project.name)) return null;
	return (
		<>
			<IconButton
				aria-label={t("newProject")}
				className={styles.quietButton}
				data-look-new-project=""
				density="compact"
				hierarchy="tertiary"
				onClick={() => setAdding(true)}
				title={t("newProject")}
			>
				<AddIcon />
			</IconButton>
			{adding ? (
				<AddThing
					onAdded={() => setAdding(false)}
					onClose={() => setAdding(false)}
					opens
					start={{ kind: Project.name }}
					workspace={model.root}
				/>
			) : null}
		</>
	);
}

const NO_ROWS: readonly RailRow[] = [];

/** The projects the reader pinned, as rail rows; none while the list isn't in. */
function usePinnedProjects(root: WorkspaceId): readonly RailRow[] {
	const list = useSelection(PinnedProjects, { workspace: root });
	const rows = list.kind === "ready" ? list.rows : undefined;
	return useMemo(() => {
		if (rows === undefined || rows.length === 0) return NO_ROWS;
		return rows.map(
			({ row, parent, kind, name, touchedAt, attention, summary, marks }): RailRow => ({
				kind: "workspace",
				workspace: row,
				workspaceKind: kind,
				name,
				path: [parent, row],
				presence: { kind: "present", touchedAt, attention, summary, marks },
				access: undefined,
			}),
		);
	}, [rows]);
}

const NO_THINGS: LevelThings = { kind: "ready", content: [], here: [], above: [], aboveCount: 0, hidden: [] };

const ICON = { lead: "icon" } as const;

/** Each section's model: the rail's own, its top level cut to the section's share. */
function useSectionModels(model: RailModel, pinned: readonly RailRow[]) {
	const touch = useMemo(() => matchMedia("(hover: none)").matches, []);
	return useMemo(() => {
		const held = new Set(pinned.map((row) => row.workspace));
		const withoutThings: RailModel["things"] = (workspace, ...rest) =>
			workspace === model.root ? NO_THINGS : model.things(workspace, ...rest);
		return {
			pinned: {
				...model,
				level: topLevel(model, () => ({ sessions: NO_ROWS, places: pinned })),
				things: withoutThings,
				// A touch screen draws a fold without its icon; here the icon is what tells a project from a chat.
				look: (row: RailRow) => ({
					...model.look(row),
					...(touch && row.kind === "workspace" && row.workspaceKind === Project.name ? ICON : {}),
				}),
			},
			pinnedChats: {
				...model,
				look: (row: RailRow) => ({
					...model.look(row),
					lead: "icon" as const,
					icon: { kind: "kind" as const, component: ChatBubbleIcon },
				}),
			},
			projects: {
				...model,
				level: topLevel(model, ({ places }) => ({
					sessions: NO_ROWS,
					places: places.filter((row) => !held.has(row.workspace)),
				})),
				things: withoutThings,
			},
			chats: { ...model, level: topLevel(model, ({ sessions }) => ({ sessions, places: NO_ROWS })) },
		};
	}, [model, pinned, touch]);
}

/** `model.level` with the root's rows cut by `share`, one answer per level so unchanged rows stay put. */
function topLevel(
	model: RailModel,
	share: (level: LevelModel) => Pick<LevelModel, "sessions" | "places">,
): RailModel["level"] {
	const answers = new WeakMap<LevelModel, LevelModel>();
	return (held) => {
		const level = model.level(held);
		if (level.workspace !== model.root) return level;
		const known = answers.get(level);
		if (known !== undefined) return known;
		const cut = { workspace: level.workspace, ...share(level) };
		answers.set(level, cut);
		return cut;
	};
}
