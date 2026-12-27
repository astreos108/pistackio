// The open tabs on the page: which chats and projects are open, kept on this device, and which one the address shows.

import { arr, bool, type WorkspaceId, WorkspaceId as WorkspaceIdSchema } from "@earendil-works/pi-roam/v1";
import { homePath, navigate, plugin, slotOf, useHost, useLinks, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import { useRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { tabsPlugin } from "./plugin.ts";
import { withoutTab, withTab } from "./tabs.ts";

const own = plugin(tabsPlugin.name);

/** The coding app, the one with tabs. */
export const CODING_APP = plugin("pi.coding").app("app");

/** The open tabs, in their order. */
export const Tabs = own.pageSlot<readonly WorkspaceId[]>("tabs", {
	initial: [],
	stored: { version: 1, schema: arr(WorkspaceIdSchema) },
});

/** Whether the tabs stand side by side. */
export const Stacked = own.pageSlot("stacked", { initial: false, stored: { version: 1, schema: bool() } });

/** The coding app's own screens over a place, which are no tab: a new chat, settings, the inbox. */
const SCREENS: ReadonlySet<string> = new Set(["~new", "~settings", "~inbox"]);

/** The chat or project the address shows in the coding app; `undefined` for anything else. */
export function useActiveTab(): WorkspaceId | undefined {
	const route = useRoute();
	if (route.kind !== "target" || route.target.kind !== "workspace" || route.path.length < 2) return undefined;
	if (route.face.kind !== "app" || route.face.app !== CODING_APP) return undefined;
	const [first] = route.piece;
	return first !== undefined && SCREENS.has(first) ? undefined : route.target.workspace;
}

/** Gives what the address shows a tab, beside the one it was opened from. */
export function useTabForAddress(): void {
	const active = useActiveTab();
	const tabs = slotOf(useHost(), Tabs);
	const ready = useSyncExternalStore(tabs.subscribe, tabs.ready);
	const from = useRef<WorkspaceId>(undefined);
	useEffect(() => {
		if (!ready || active === undefined) return;
		tabs.set((before) => withTab(before, active, from.current));
		from.current = active;
	}, [active, ready, tabs]);
}

/** Closes a tab; the one shown gives way to its neighbour, the last one to a new chat. */
export function useCloseTab(): (tab: WorkspaceId) => void {
	const links = useLinks();
	const active = useActiveTab();
	const [tabs, setTabs] = usePageSlot(Tabs);
	return useCallback(
		(tab) => {
			const { tabs: left, next } = withoutTab(tabs, tab);
			setTabs(left);
			if (tab !== active) return;
			if (next === undefined) navigate(homePath([], CODING_APP));
			else links.open({ kind: "workspace", workspace: next });
		},
		[active, links, setTabs, tabs],
	);
}
