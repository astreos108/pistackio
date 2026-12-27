// Where the coding app's main area is on the page, for the columns to stand in. The title bar tells whether the coding
// app shows with tabs; the main area is then found by the app's own mark, so any sidebar works, Pi Roam's or another
// plugin's.

import { useLayoutEffect, useSyncExternalStore } from "react";

const MAIN = "[data-coding-app=desktop] > main";

let main: HTMLElement | null = null;
const followers = new Set<() => void>();

function found(element: HTMLElement | null): void {
	if (element === main) return;
	main = element;
	for (const changed of followers) changed();
}

function follow(changed: () => void): () => void {
	followers.add(changed);
	return () => followers.delete(changed);
}

/** The coding app's main area; `null` while the app isn't shown, or shows as on a phone. */
export function useMainArea(): HTMLElement | null {
	return useSyncExternalStore(follow, () => main);
}

/** Looks for the main area while `shown`, and again whenever the one found leaves the page. */
export function useFindMainArea(shown: boolean): void {
	useLayoutEffect(() => {
		if (!shown) return;
		// The page is only watched until the main area is there: a chat being written changes it all the time.
		const page = new MutationObserver(() => look());
		// An element that leaves the page changes its size to none, which this hears.
		const size = new ResizeObserver(() => {
			if (main !== null && !main.isConnected) look();
		});
		const look = () => {
			const element = document.querySelector<HTMLElement>(MAIN);
			found(element);
			page.disconnect();
			size.disconnect();
			if (element === null)
				page.observe(document.body, { attributeFilter: ["data-coding-app"], childList: true, subtree: true });
			else size.observe(element);
		};
		look();
		return () => {
			page.disconnect();
			size.disconnect();
			found(null);
		};
	}, [shown]);
}
