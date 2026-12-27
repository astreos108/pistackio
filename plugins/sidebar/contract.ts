// What the server and the page share: the pin on a project, the list of pinned projects, and what the limits panel asks.

import {
	arr,
	bool,
	int,
	marked,
	method,
	num,
	obj,
	oneOf,
	opt,
	Server,
	type Static,
	str,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { sidebarPlugin } from "./plugin.ts";

/** Whether the person pinned a project. Chats keep Pi Roam's own pin. */
export const PinnedProject = sidebarPlugin.mark("pinned-project", bool(), false);

/** The projects a person pinned anywhere below a place, the newest activity first. */
export const PinnedProjects = sidebarPlugin.selection("pinned-projects", {
	kinds: [Project],
	depth: "below",
	where: marked(PinnedProject, true),
	sort: [{ by: "touchedAt", dir: "desc" }],
});

/** The accounts the limits panel shows, in its order. */
export const PROVIDERS = ["claude", "codex", "antigravity"] as const;

const ProviderName = oneOf(...PROVIDERS);

/** An account the limits panel shows. */
export type ProviderName = Static<typeof ProviderName>;

/** One limit as the account's own tool gives it: percent used, and when it starts again if the tool says. */
const Limit = obj({
	title: str(),
	used: num(),
	/** A time in milliseconds, where the tool gives one. */
	resetsAt: opt(num()),
	/** The tool's own words for the time, where it gives only words. */
	resets: opt(str()),
});

/** One limit of an account (see the schema). */
export type Limit = Static<typeof Limit>;

/**
 * What an account said: its limits (`in`), or plainly why there are none: signed out, its tool isn't installed, it
 * gave no limits this time, or this panel isn't set to ask it.
 */
const Reading = obj({
	state: oneOf("in", "out", "missing", "unread", "off"),
	plan: opt(str()),
	limits: arr(Limit),
	/** When the tool was asked, in milliseconds. */
	at: int(),
});

/** What an account said of its limits (see the schema). */
export type Reading = Static<typeof Reading>;

/** What each account has left, read by its own command line tool on this computer. Owners only. */
export const Limits = sidebarPlugin.remote("limits", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	methods: { read: method(obj({ provider: ProviderName, fresh: bool() }), Reading) },
});
