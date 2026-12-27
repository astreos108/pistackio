// The tabs' rules and where stacked columns stand.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { columnWidth, inSight, movedTab, SPINE, scrollTo, withoutTab, withTab } from "../tabs.ts";

const [a, b, c, d]: WorkspaceId[] = ["a", "b", "c", "d"].map((name) => ids.workspace(name)) as [
	WorkspaceId,
	WorkspaceId,
	WorkspaceId,
	WorkspaceId,
];

test("a new tab stands beside the one it was opened from, an open one stays", () => {
	assert.deepEqual(withTab([a, b], c, a), [a, c, b]);
	assert.deepEqual(withTab([a, b], c, undefined), [a, b, c]);
	assert.deepEqual(withTab([a, b], b, a), [a, b]);
});

test("a closed tab gives way to the next, else the one before, else none", () => {
	assert.deepEqual(withoutTab([a, b, c], b), { tabs: [a, c], next: c });
	assert.deepEqual(withoutTab([a, b, c], c), { tabs: [a, b], next: b });
	assert.deepEqual(withoutTab([a], a), { tabs: [], next: undefined });
});

test("a dragged tab takes the place it is dropped on", () => {
	assert.deepEqual(movedTab([a, b, c, d], a, c), [b, c, a, d]);
	assert.deepEqual(movedTab([a, b, c, d], d, b), [a, d, b, c]);
	assert.deepEqual(movedTab([a, b], a, a), [a, b]);
});

test("columns share the room while readable, then slide with every spine in sight", () => {
	assert.equal(columnWidth(1200, 1), 1200);
	assert.equal(columnWidth(1200, 2), 600);
	const room = 1100;
	const count = 5;
	const width = columnWidth(room, count);
	assert.ok(width <= room - SPINE * (count - 1));
	for (let at = 0; at < count; at++) {
		const now = scrollTo(at, count, width, room, 0);
		const start = at * width - now;
		assert.ok(start >= at * SPINE, `column ${at} starts after the spines before it`);
		assert.ok(start + width <= room - (count - 1 - at) * SPINE, `column ${at} ends before the spines after it`);
		assert.ok(inSight(at, count, width, room, now));
	}
	assert.equal(inSight(4, count, width, room, 0), false);
});
