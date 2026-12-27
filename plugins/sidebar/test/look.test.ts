// The head script puts the look's one stylesheet on the page and keeps it where the page's hold finds it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { HEAD_SCRIPT, KEPT_AS } from "../head-script.ts";
import { LOOK } from "../look.ts";

test("the head script adds the look once and keeps its sheet", () => {
	class CSSStyleSheet {
		text = "";
		replaceSync(text: string) {
			this.text = text;
		}
	}
	const window: Record<string, unknown> = {};
	const document: { adoptedStyleSheets: CSSStyleSheet[] } = { adoptedStyleSheets: [] };
	runInNewContext(HEAD_SCRIPT, { CSSStyleSheet, window, document });
	assert.equal(document.adoptedStyleSheets.length, 1);
	assert.equal(document.adoptedStyleSheets[0]?.text, LOOK);
	assert.equal(window[KEPT_AS], document.adoptedStyleSheets[0]);
});
