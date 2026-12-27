// The open tabs as plain data, and where stacked columns stand. No React, so each rule is one test.

import type { WorkspaceId } from "@earendil-works/pi-roam/v1";

/** `tabs` with `tab` in it: where it is already, else right after `after` (the tab it was opened from), else last. */
export function withTab(
	tabs: readonly WorkspaceId[],
	tab: WorkspaceId,
	after: WorkspaceId | undefined,
): readonly WorkspaceId[] {
	if (tabs.includes(tab)) return tabs;
	const at = after === undefined ? -1 : tabs.indexOf(after);
	return at === -1 ? [...tabs, tab] : [...tabs.slice(0, at + 1), tab, ...tabs.slice(at + 1)];
}

/** `tabs` without `tab`, and the tab to show in its place where it was the one shown: the next, else the one before. */
export function withoutTab(
	tabs: readonly WorkspaceId[],
	tab: WorkspaceId,
): { readonly tabs: readonly WorkspaceId[]; readonly next: WorkspaceId | undefined } {
	const at = tabs.indexOf(tab);
	const left = tabs.filter((each) => each !== tab);
	return { tabs: left, next: left[at] ?? left[at - 1] };
}

/** `tabs` with `tab` moved to where `onto` stands. */
export function movedTab(tabs: readonly WorkspaceId[], tab: WorkspaceId, onto: WorkspaceId): readonly WorkspaceId[] {
	const from = tabs.indexOf(tab);
	const to = tabs.indexOf(onto);
	if (from === -1 || to === -1 || from === to) return tabs;
	const left = tabs.filter((each) => each !== tab);
	return [...left.slice(0, to), tab, ...left.slice(to)];
}

/** A stacked column's spine: what stays in sight of it while others cover it. */
export const SPINE = 40;

/** The narrowest a column gets before columns slide over each other, and its width once they do. */
const FITS = 440;
const SLIDES = 600;

/** Each column's width in `room` for `count` columns: an even share while that is readable, else a set width. */
export function columnWidth(room: number, count: number): number {
	const share = room / Math.max(1, count);
	if (share >= FITS || count <= 1) return Math.floor(share);
	return Math.floor(Math.max(Math.min(SLIDES, room - SPINE * (count - 1)), Math.min(360, room)));
}

/** The scroll nearest `now` that shows column `at` whole between the spines on either side of it. */
export function scrollTo(at: number, count: number, width: number, room: number, now: number): number {
	const most = at * (width - SPINE);
	const least = at * width + width - room + (count - 1 - at) * SPINE;
	return Math.max(0, Math.min(most, Math.max(least, now)));
}

/** Whether more than column `at`'s spine is in sight at scroll `now`. */
export function inSight(at: number, count: number, width: number, room: number, now: number): boolean {
	const start = at * width - now;
	const covered = start + width <= (at + 1) * SPINE;
	const ahead = start >= room - (count - at) * SPINE;
	return !covered && !ahead;
}
