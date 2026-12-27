// Puts the look on the page before its first paint, so it never flashes in Pi Roam's own look. The stylesheet is kept
// on the window under one name, so the page's hold (web.tsx) finds the same one.

import { LOOK } from "./look.ts";

/** The window property that keeps the look's stylesheet. */
export const KEPT_AS = "__pistackioSidebar";

export const HEAD_SCRIPT = `(() => {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(${JSON.stringify(LOOK).replaceAll("<", "\\u003c")});
	window[${JSON.stringify(KEPT_AS)}] = sheet;
	document.adoptedStyleSheets.push(sheet);
})();`;
