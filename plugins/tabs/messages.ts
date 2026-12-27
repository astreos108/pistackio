// The words this plugin puts on the page.

import { tabsPlugin } from "./plugin.ts";

export const messages = tabsPlugin.messages({
	en: {
		tabs: "Open tabs",
		closeTab: (name: string) => `Close ${name}`,
		newTab: "New chat",
		stack: "Stack tabs side by side",
		unstack: "Show one tab at a time",
		gone: "Not available",
	},
});
