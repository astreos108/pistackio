// The stacked tabs: every open tab as a column over the coding app's main area, sliding over each other like Obsidian's
// stacked tabs, each leaving its spine (its name, turned) in sight. A page hold draws the columns, so a move between tabs
// keeps every column as it is, and what a column shows changes nothing of the app around it (its sidebar's selection).
// The address is always the active column; a screen that is no tab (a new chat, settings) shows alone in their place.

import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { sessionOf } from "@earendil-works/pi-roam/v1";
import {
	CloseSmallIcon,
	createPortal,
	HostedView,
	NotAvailable,
	useLinks,
	useMessages,
	usePageSlot,
} from "@earendil-works/pi-roam/v1/web";
import { SessionFrame } from "@earendil-works/pi-roam/v1/web/coding";
import { useLayoutEffect, useRef, useState } from "react";
import { useMainArea } from "./main-area.ts";
import { messages } from "./messages.ts";
import { Stacked, Tabs, useActiveTab, useCloseTab, useTabForAddress } from "./open-tabs.ts";
import { useTabLook } from "./tab-strip.tsx";
import styles from "./tabs.module.css";
import { columnWidth, inSight, SPINE, scrollTo } from "./tabs.ts";

/** Follows the address into the tabs and, while they are stacked, draws them (see the file's head). */
export function StackHold() {
	useTabForAddress();
	const active = useActiveTab();
	const [tabs] = usePageSlot(Tabs);
	const [stacked] = usePageSlot(Stacked);
	const main = useMainArea();
	const { left, width: room } = useBox(main);
	useLayoutEffect(() => {
		if (main === null) return;
		const { style } = document.documentElement;
		style.setProperty("--stack-main-left", `${left}px`);
		return () => void style.removeProperty("--stack-main-left");
	}, [main, left]);
	const shows = main !== null && stacked && active !== undefined && tabs.includes(active);
	useLayoutEffect(() => {
		if (!shows) return;
		main.setAttribute("data-stacked-tabs", "");
		return () => main.removeAttribute("data-stacked-tabs");
	}, [main, shows]);
	// Kept while a screen that is no tab shows, only hidden, so coming back finds every column as it was.
	if (main === null || !stacked || tabs.length === 0) return null;
	return createPortal(<Columns active={active} hidden={!shows} room={room} tabs={tabs} />, main);
}

/**
 * `element`'s content box (inside any padding a look gives the main area): its left edge and width, following it.
 */
function useBox(element: HTMLElement | null): { readonly left: number; readonly width: number } {
	const [box, setBox] = useState({ left: 0, width: 0 });
	useLayoutEffect(() => {
		if (element === null) return;
		const measure = () => {
			const rect = element.getBoundingClientRect();
			const style = getComputedStyle(element);
			const start = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.borderLeftWidth);
			const end = Number.parseFloat(style.paddingRight) + Number.parseFloat(style.borderRightWidth);
			const left = rect.left + start;
			const width = Math.max(0, rect.width - start - end);
			setBox((before) => (before.left === left && before.width === width ? before : { left, width }));
		};
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		measure();
		return () => observer.disconnect();
	}, [element]);
	return box;
}

/** The columns in their scroller. */
function Columns({
	tabs,
	active,
	room,
	hidden,
}: {
	readonly tabs: readonly WorkspaceId[];
	readonly active: WorkspaceId | undefined;
	readonly room: number;
	readonly hidden: boolean;
}) {
	const { t } = useMessages(messages);
	const scroller = useRef<HTMLDivElement>(null);
	const [scroll, setScroll] = useState(0);
	const count = tabs.length;
	const width = columnWidth(room, count);
	const at = active === undefined ? -1 : tabs.indexOf(active);
	useLayoutEffect(() => {
		const element = scroller.current;
		if (element === null || at === -1 || room === 0 || hidden) return;
		element.scrollTo({ left: scrollTo(at, count, width, room, element.scrollLeft), behavior: "smooth" });
	}, [at, count, width, room, hidden]);
	return (
		<section
			aria-label={t("tabs")}
			className={styles.stack}
			data-stack-columns=""
			hidden={hidden}
			onScroll={(event) => {
				if (event.target === scroller.current) setScroll(scroller.current.scrollLeft);
			}}
			ref={scroller}
		>
			{tabs.map((tab, place) => (
				<Column
					active={tab === active}
					key={tab}
					near={tab === active || inSight(place, count, width, room, scroll)}
					style={{ inlineSize: width, left: place * SPINE, right: (count - place) * SPINE - width }}
					tab={tab}
				/>
			))}
		</section>
	);
}

/** One column: its spine, and its chat or project from the first time it comes in sight. */
function Column({
	tab,
	active,
	near,
	style,
}: {
	readonly tab: WorkspaceId;
	readonly active: boolean;
	readonly near: boolean;
	readonly style: { readonly inlineSize: number; readonly left: number; readonly right: number };
}) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const close = useCloseTab();
	const { name, session, Icon } = useTabLook(tab);
	const [met, setMet] = useState(near);
	if (near && !met) setMet(true);
	const [piece, setPiece] = useState<readonly string[]>([]);
	const target = { kind: "workspace", workspace: tab } as const;
	const shown = name === null ? t("gone") : (name ?? "");
	return (
		<article
			aria-label={shown}
			className={styles.column}
			data-active={active ? "" : undefined}
			data-stack-column={tab}
			// A press anywhere in a column makes it the one the address names, with no Back step of its own.
			onPointerDownCapture={() => {
				if (!active) links.replace(target);
			}}
			style={style}
		>
			<header className={styles.spine} style={{ inlineSize: SPINE }}>
				<button aria-label={t("closeTab", shown)} className={styles.close} onClick={() => close(tab)} type="button">
					<CloseSmallIcon />
				</button>
				<a className={styles.spineLink} draggable={false} href={links.href(target)} title={shown}>
					<Icon />
					<span className={styles.spineName}>{shown}</span>
				</a>
			</header>
			<div className={styles.content}>
				{!met || name === undefined ? null : name === null ? (
					<NotAvailable />
				) : session ? (
					<SessionFrame session={sessionOf(tab)} />
				) : (
					<div className={styles.hosted}>
						<HostedView onPiece={setPiece} piece={piece} target={target} />
					</div>
				)}
			</div>
		</article>
	);
}
