// The page's side: the look on an open page while the plugin is on (an edit or switching it off shows at once, with no
// reload), the sidebar, and Pin on a project's menu.
import { defineFacet, MyMarks, Translations } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { Components, componentOf, KeepIcon, KeepOffIcon, pageHold, useHeld } from "@earendil-works/pi-roam/v1/web";
import { CodingRailActions, type RailAction, type RailRow, RailView } from "@earendil-works/pi-roam/v1/web/coding";
import { useLayoutEffect } from "react";
import { PinnedProject } from "./contract.ts";
import { KEPT_AS } from "./head-script.ts";
import { LOOK } from "./look.ts";
import { messages } from "./messages.ts";
import { Rail } from "./rail.tsx";

function LookHold() {
	useLayoutEffect(() => {
		const kept: unknown = Reflect.get(window, KEPT_AS);
		const sheet = kept instanceof CSSStyleSheet ? kept : new CSSStyleSheet();
		sheet.replaceSync(LOOK);
		Reflect.set(window, KEPT_AS, sheet);
		if (!document.adoptedStyleSheets.includes(sheet)) document.adoptedStyleSheets.push(sheet);
		return () => {
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((each) => each !== sheet);
		};
	}, []);
	return null;
}

const NO_READ = [] as const;

export default defineFacet((_host, self) => {
	// A menu item runs outside React, so the hold keeps the person's marks where it finds them.
	let pin: ((row: RailRow, pinned: boolean, ctx: Parameters<RailAction["run"]>[1]) => Promise<void>) | undefined;
	function PinHold() {
		const marks = useHeld(MyMarks, {}, NO_READ);
		const own = marks.kind === "ready" ? marks.held.plain : undefined;
		useLayoutEffect(() => {
			pin =
				own === undefined
					? undefined
					: async ({ workspace }, value, ctx) => {
							await own.set({ workspace, row: workspace, mark: PinnedProject.name, value }, ctx);
						};
			return () => {
				pin = undefined;
			};
		}, [own]);
		return null;
	}
	const isProject = (row: RailRow, pinned: boolean) =>
		row.kind === "workspace" &&
		row.workspaceKind === Project.name &&
		row.presence.kind === "present" &&
		(row.presence.marks[PinnedProject.name] === true) === pinned;

	pageHold(self, LookHold);
	pageHold(self, PinHold);
	self.contribute(CodingRailActions, [
		{
			id: "pistackio.sidebar.pin-project",
			title: messages.message("pinProject"),
			order: 2,
			icon: KeepIcon,
			appliesTo: (row) => isProject(row, false),
			run: async (row, ctx) => pin?.(row, true, ctx),
		},
		{
			id: "pistackio.sidebar.unpin-project",
			title: messages.message("unpinProject"),
			order: 2,
			icon: KeepOffIcon,
			appliesTo: (row) => isProject(row, true),
			run: async (row, ctx) => pin?.(row, false, ctx),
		},
	]);
	self.contribute(Translations, messages.translations);
	self.contribute(Components, [componentOf(RailView, Rail, { replaces: true })]);
});
