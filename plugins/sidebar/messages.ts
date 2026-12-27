// The words this plugin puts on the page.

import { sidebarPlugin } from "./plugin.ts";

export const messages = sidebarPlugin.messages({
	en: {
		rail: "Sidebar",
		new: "New chat",
		newMore: "Add something else",
		pinned: "Pinned",
		pinnedHint: "Pin a chat or a project from its ⋯ menu.",
		projects: "Projects",
		newProject: "New project",
		chats: "Chats",
		pinProject: "Pin project",
		unpinProject: "Unpin project",
		limits: "Your own plans",
		refresh: "Check again",
		claude: "Claude",
		codex: "ChatGPT",
		antigravity: "Antigravity",
		asking: "Checking…",
		out: "Signed out",
		missing: "Not installed",
		unread: "Couldn't read",
		offline: "No connection",
		lastRead: (when: string) => `Last read ${when}`,
		off: "Not connected",
		fiveHours: "5h",
		week: "week",
		left: (percent: number) => `${percent}% left`,
		noReset: "no reset time given",
		resets: (when: string) => `resets ${when}`,
		checked: (when: string) => `Checked ${when}`,
		details: (name: string) => `${name}, every limit`,
	},
});
