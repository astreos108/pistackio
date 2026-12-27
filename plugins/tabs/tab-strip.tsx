// The window's title bar with the open tabs in it, starting where the sidebar ends. Pi Roam's own bar draws the rest.
// A phone keeps Pi Roam's bar as it is.

import { IconButton } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	ChatBubbleIcon,
	CloseSmallIcon,
	homePath,
	navigate,
	useKindIcon,
	useLinks,
	useMessages,
	usePageSlot,
	useWorkspace,
	ViewAgendaIcon,
	ViewColumn2Icon,
} from "@earendil-works/pi-roam/v1/web";
import type { TitleBarViewProps } from "@earendil-works/pi-roam/v1/web/chrome";
import { useDrawingApp } from "@earendil-works/pi-roam/v1/web/kit";
import { type ComponentType, useLayoutEffect, useRef, useState } from "react";
import { useFindMainArea } from "./main-area.ts";
import { messages } from "./messages.ts";
import { CODING_APP, Stacked, Tabs, useActiveTab, useCloseTab } from "./open-tabs.ts";
import styles from "./tabs.module.css";
import { movedTab } from "./tabs.ts";

/** Pi Roam's title bar, with the tabs in its middle over the coding app. */
export function TitleBarWithTabs(props: TitleBarViewProps) {
	const { BuiltIn } = props;
	const tabs = useDrawingApp() === CODING_APP && props.form !== "phone";
	useFindMainArea(tabs);
	return tabs ? <BuiltIn {...props} title={<TabStrip />} /> : <BuiltIn {...props} />;
}

const INFO = ["info"] as const;

/** A tab's name and icon, live; `name` is `undefined` while it loads, `null` once it can't be opened. */
export function useTabLook(tab: WorkspaceId): {
	readonly name: string | null | undefined;
	readonly session: boolean | undefined;
	readonly Icon: ComponentType;
} {
	const iconOf = useKindIcon();
	const place = useWorkspace(tab, INFO);
	if (place.kind !== "ready")
		return { name: place.kind === "loading" ? undefined : null, session: undefined, Icon: ChatBubbleIcon };
	const { kind, name } = place.held.data.info;
	const session = kind === SessionWorkspace.name;
	return { name, session, Icon: session ? ChatBubbleIcon : iconOf(kind) };
}

/** The open tabs, a new chat, and the switch between one tab and tabs side by side. */
function TabStrip() {
	const { t } = useMessages(messages);
	const active = useActiveTab();
	const close = useCloseTab();
	const [tabs, setTabs] = usePageSlot(Tabs);
	const [stacked, setStacked] = usePageSlot(Stacked);
	const [dragged, setDragged] = useState<WorkspaceId>();
	const strip = useRef<HTMLDivElement>(null);
	// The strip starts at the main area's edge, which the sidebar's width moves (`stack.tsx` publishes it).
	useLayoutEffect(() => {
		const element = strip.current;
		const bar = element?.parentElement;
		if (!element || !bar) return;
		const place = () => element.style.setProperty("--strip-left", `${element.getBoundingClientRect().left}px`);
		const observer = new ResizeObserver(place);
		observer.observe(bar);
		place();
		return () => observer.disconnect();
	}, []);
	return (
		<div className={styles.strip} data-stack-tabs="" ref={strip}>
			<nav aria-label={t("tabs")} className={styles.tabs}>
				{tabs.map((tab) => (
					<Tab
						active={tab === active}
						key={tab}
						onClose={() => close(tab)}
						onDrag={setDragged}
						onDropOn={() => {
							if (dragged !== undefined) setTabs((before) => movedTab(before, dragged, tab));
							setDragged(undefined);
						}}
						tab={tab}
					/>
				))}
			</nav>
			<IconButton
				aria-label={t("newTab")}
				className={styles.button}
				data-stack-new-tab=""
				density="compact"
				hierarchy="tertiary"
				onClick={() => navigate(homePath([], CODING_APP))}
				title={t("newTab")}
			>
				<AddIcon />
			</IconButton>
			<span className={styles.space} />
			<IconButton
				aria-label={t(stacked ? "unstack" : "stack")}
				aria-pressed={stacked}
				className={styles.button}
				data-stack-switch=""
				density="compact"
				hierarchy="tertiary"
				onClick={() => setStacked(!stacked)}
				title={t(stacked ? "unstack" : "stack")}
			>
				{stacked ? <ViewAgendaIcon /> : <ViewColumn2Icon />}
			</IconButton>
		</div>
	);
}

/** One tab: a link to its chat or project, dragged to reorder, closed by its × or a middle click. */
function Tab({
	tab,
	active,
	onClose,
	onDrag,
	onDropOn,
}: {
	readonly tab: WorkspaceId;
	readonly active: boolean;
	readonly onClose: () => void;
	readonly onDrag: (tab: WorkspaceId | undefined) => void;
	readonly onDropOn: () => void;
}) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const { name, Icon } = useTabLook(tab);
	const shown = name === null ? t("gone") : (name ?? "");
	const element = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		if (active) element.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
	}, [active]);
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: a drop and a middle click are extras; the link and × are the controls.
		<div
			className={styles.tab}
			data-active={active ? "" : undefined}
			data-stack-tab={tab}
			onAuxClick={(event) => {
				if (event.button !== 1) return;
				event.preventDefault();
				onClose();
			}}
			onDragOver={(event) => event.preventDefault()}
			onDrop={(event) => {
				event.preventDefault();
				onDropOn();
			}}
			ref={element}
		>
			<a
				aria-current={active ? "page" : undefined}
				className={styles.link}
				draggable
				href={links.href({ kind: "workspace", workspace: tab })}
				onDragEnd={() => onDrag(undefined)}
				onDragStart={() => onDrag(tab)}
				title={shown}
			>
				<Icon />
				<span className={styles.name}>{shown}</span>
			</a>
			<button aria-label={t("closeTab", shown)} className={styles.close} onClick={onClose} type="button">
				<CloseSmallIcon />
			</button>
		</div>
	);
}
