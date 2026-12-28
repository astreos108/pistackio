// The look itself: one stylesheet over Pi Roam's own design tokens, with a few rules for shapes the tokens don't reach.
// Rules find elements by Pi Roam's data attributes, which its docs and tests name. The few that need a class match part
// of its name; if an update renames one, that detail goes back to Pi Roam's look and nothing else changes.
//
// The shape of it: a near-black frame (the sidebar and the title bar) with the main area floating on it as soft,
// rounded panels, one per stacked tab. Bold titles, rounded cards, pill tags and one warm red for what's selected.

/** The frame's colors, the same in light and dark: the sidebar, the title bar and the gaps between panels. */
const FRAME = `
	--semantic-color-background-canvas: var(--look-frame);
	--semantic-color-background-surface: #1a1a1c;
	--semantic-color-background-fill-secondary: #1f1f21;
	--semantic-color-background-fill-secondary-hover: #262628;
	--semantic-color-background-fill-secondary-active: #2e2e31;
	--semantic-color-background-fill-ghost-neutral-hover: rgb(255 255 255 / 0.06);
	--semantic-color-background-fill-ghost-neutral-active: rgb(255 255 255 / 0.1);
	--semantic-color-background-fill-ghost-hover: rgb(255 255 255 / 0.06);
	--semantic-color-background-fill-ghost-active: rgb(255 255 255 / 0.1);
	--semantic-color-background-fill-primary: #f2f2f2;
	--semantic-color-background-fill-primary-hover: #dcdcdc;
	--semantic-color-background-fill-primary-active: #c8c8c8;
	--semantic-color-text-on-primary-fill: #111112;
	--semantic-color-text-primary: #e9e9ea;
	--semantic-color-text-secondary: #8b8b90;
	--semantic-color-icon-primary: #d6d6d8;
	--semantic-color-icon-secondary: #8b8b90;
	--semantic-color-border-edge: rgb(255 255 255 / 0.06);
	--semantic-color-border-secondary: rgb(255 255 255 / 0.08);
	--semantic-color-border-primary: rgb(255 255 255 / 0.16);
	--semantic-color-focus-halo: rgb(110 150 255 / 0.5);
`;

/** Colors of the dark look: a black frame, charcoal panels, lighter cards. */
const DARK = `
	--look-frame: #0b0b0c;
	--look-panel: #1c1c1e;
	--look-action: #f2f2f2;
	--look-action-hover: #dcdcdc;
	--look-on-action: #111112;
	--look-idle-action: #3a3a3d;
	--look-idle-on-action: #8e8e93;
	--look-field: #232325;
	--look-hairline: rgb(255 255 255 / 0.07);
	--look-shade: rgb(0 0 0 / 0.5);
	--semantic-color-background-canvas: #1c1c1e;
	--semantic-color-background-surface: #232325;
	--semantic-color-background-fill-secondary: #262628;
	--semantic-color-background-fill-secondary-hover: #2e2e31;
	--semantic-color-background-fill-secondary-active: #38383b;
	--semantic-color-background-fill-ghost-neutral-hover: rgb(255 255 255 / 0.05);
	--semantic-color-background-fill-ghost-neutral-active: rgb(255 255 255 / 0.09);
	--semantic-color-background-fill-ghost-hover: rgb(255 255 255 / 0.05);
	--semantic-color-background-fill-ghost-active: rgb(255 255 255 / 0.09);
	--semantic-color-background-fill-primary: #f2f2f2;
	--semantic-color-background-fill-primary-hover: #dcdcdc;
	--semantic-color-background-fill-primary-active: #c8c8c8;
	--semantic-color-text-on-primary-fill: #111112;
	--semantic-color-text-primary: #ededee;
	--semantic-color-text-secondary: #8e8e93;
	--semantic-color-text-link: #9fb4ff;
	--semantic-color-text-information: #9fb4ff;
	--semantic-color-border-edge: rgb(255 255 255 / 0.06);
	--semantic-color-border-secondary: rgb(255 255 255 / 0.08);
	--semantic-color-background-fill-selected: #ef6650;
	--semantic-color-background-fill-selected-hover: #f37b67;
	--semantic-color-background-fill-selected-active: #e0533d;
	--semantic-color-border-information: #8aa2ff;
	--semantic-color-focus-ring: #8aa2ff;
	--semantic-color-focus-halo: rgb(138 162 255 / 0.45);
	--semantic-color-background-fill-secondary-positive: rgb(80 196 120 / 0.16);
	--semantic-color-text-on-secondary-fill-positive: #8adba3;
	--semantic-color-background-fill-secondary-information: rgb(110 140 255 / 0.18);
	--semantic-color-text-on-secondary-fill-information: #a9bbff;
	--semantic-color-background-fill-secondary-warning: rgb(240 170 60 / 0.16);
	--semantic-color-text-on-secondary-fill-warning: #f2c26e;
	--semantic-color-background-fill-secondary-negative: rgb(239 102 80 / 0.18);
	--semantic-color-text-on-secondary-fill-negative: #ff9b89;
	--semantic-shadow-popup: 0 10px 32px rgb(0 0 0 / 0.5);
`;

/** Colors of the light look: the same black frame, warm off-white panels and soft gray cards. */
const LIGHT = `
	--look-frame: #0f0f10;
	--look-panel: #fbfaf8;
	--look-action: #18181a;
	--look-action-hover: #2f2f31;
	--look-on-action: #ffffff;
	--look-idle-action: #dddcd8;
	--look-idle-on-action: #ffffff;
	--look-field: #ffffff;
	--look-hairline: rgb(0 0 0 / 0.07);
	--look-shade: rgb(0 0 0 / 0.35);
	--semantic-color-background-canvas: #fbfaf8;
	--semantic-color-background-surface: #ffffff;
	--semantic-color-background-fill-secondary: #f2f1ee;
	--semantic-color-background-fill-secondary-hover: #ebeae6;
	--semantic-color-background-fill-secondary-active: #e3e2dd;
	--semantic-color-background-fill-ghost-neutral-hover: rgb(0 0 0 / 0.04);
	--semantic-color-background-fill-ghost-neutral-active: rgb(0 0 0 / 0.07);
	--semantic-color-background-fill-ghost-hover: rgb(0 0 0 / 0.04);
	--semantic-color-background-fill-ghost-active: rgb(0 0 0 / 0.07);
	--semantic-color-background-fill-primary: #18181a;
	--semantic-color-background-fill-primary-hover: #2f2f31;
	--semantic-color-background-fill-primary-active: #424245;
	--semantic-color-text-on-primary-fill: #ffffff;
	--semantic-color-text-primary: #18181a;
	--semantic-color-text-secondary: #8b8a86;
	--semantic-color-text-link: #3557c7;
	--semantic-color-text-information: #3557c7;
	--semantic-color-border-edge: rgb(0 0 0 / 0.06);
	--semantic-color-border-secondary: rgb(0 0 0 / 0.08);
	--semantic-color-background-fill-selected: #e8533f;
	--semantic-color-background-fill-selected-hover: #d9472f;
	--semantic-color-background-fill-selected-active: #c63f29;
	--semantic-color-border-information: #4f7cff;
	--semantic-color-focus-ring: #4f7cff;
	--semantic-color-focus-halo: rgb(79 124 255 / 0.3);
	--semantic-color-background-fill-secondary-positive: #e2f3e6;
	--semantic-color-text-on-secondary-fill-positive: #2e7d4a;
	--semantic-color-background-fill-secondary-information: #e4eafb;
	--semantic-color-text-on-secondary-fill-information: #3557c7;
	--semantic-color-background-fill-secondary-warning: #fbefd9;
	--semantic-color-text-on-secondary-fill-warning: #9a6512;
	--semantic-color-background-fill-secondary-negative: #fbe3df;
	--semantic-color-text-on-secondary-fill-negative: #c2412c;
	--semantic-shadow-popup: 0 10px 32px rgb(0 0 0 / 0.14);
`;

const FONT = `ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif`;
const MONO = `ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`;

/** The gap between the panels and the frame, and the panels' corners. */
const GAP = "0.5rem";
const PANEL_RADIUS = "1rem";

/** The whole look, as the text of one stylesheet. */
export const LOOK = `
:root, :root[data-color-scheme="light"] {${LIGHT}}
@media (prefers-color-scheme: dark) { :root:not([data-color-scheme]) {${DARK}} }
:root[data-color-scheme="dark"] {${DARK}}

:root {
	--look-gap: ${GAP};
	--look-panel-radius: ${PANEL_RADIUS};
	--look-accent: var(--semantic-color-background-fill-selected);
	--semantic-font-family-ui: ${FONT};
	--semantic-font-family-prose: ${FONT};
	--semantic-font-family-code: ${MONO};
	--semantic-dimension-radius-small: 0.5rem;
	--semantic-dimension-radius-medium: 0.75rem;
	--semantic-dimension-radius-large: 1.25rem;
}

/*
 * Shapes. Nested under a doubled :root so they win over Pi Roam's own rules whichever sheet loads last. A person's
 * forced (high contrast) colors keep Pi Roam's own edges.
 */
@media not (forced-colors: active) {
:root:root {
	/* The frame: the sidebar (and the phone's drawer) and the desktop title bar share one near-black. */
	[data-coding-sidebar], [data-coding-drawer-kept], [data-title-bar][data-top-bar="desktop"] {${FRAME}}
	[data-frame]:has([data-coding-app="desktop"]), [data-coding-app="desktop"] { background: var(--look-frame); }
	[data-title-bar][data-top-bar="desktop"] {
		background: var(--look-frame);
		border-color: transparent;
		color: var(--semantic-color-text-primary);
	}

	/* Sidebar: no line beside it, rows in full white, the open one a soft pill. */
	[data-coding-sidebar], [data-coding-drawer-kept] {
		--semantic-color-text-secondary: var(--semantic-color-text-primary);
		background: var(--look-frame);
		border-color: transparent;
	}
	[data-coding-sidebar] [class*="_rail_meta"] { opacity: 0.5; }
	[data-coding-sidebar] [class*="sidebar-module_footer"], [data-coding-rail-foot] { border-color: transparent; }
	[data-coding-splitter]:not(:hover, :focus-visible, :active) { background: transparent; }
	[data-coding-row][aria-current="page"] { font-weight: 500; }
	[data-coding-rail-actions] [data-icon-start] { font: var(--semantic-typography-ui-secondary); }

	/* Search: a rounded field-like pill at the top of the sidebar. */
	[data-coding-rail-actions] > [data-icon-start]:not([data-coding-new]) {
		margin-block-start: 0.25rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.06);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.05);
		color: rgb(233 233 234 / 0.6);
	}
	[data-coding-rail-actions] > [data-icon-start]:not([data-coding-new]):hover { background: rgb(255 255 255 / 0.1); }

	/* The main area: soft rounded panels floating on the frame. */
	[data-coding-app="desktop"] > main {
		padding: 0 var(--look-gap) var(--look-gap) 0;
		background: var(--look-frame);
	}
	[data-coding-app="desktop"] > main > :not([data-stack-columns]) {
		background: var(--look-panel);
		border-radius: var(--look-panel-radius);
		overflow: clip;
	}

	/* Stacked tabs: each column its own panel, a strip of the frame between them. */
	[data-coding-app="desktop"] > main[data-stacked-tabs] { padding-inline-end: 0; }
	[data-stack-columns] { background: var(--look-frame); }
	[data-stack-column] {
		background: var(--look-panel);
		background-clip: padding-box;
		border-inline-start: 0;
		border-inline-end: var(--look-gap) solid var(--look-frame);
		border-start-start-radius: var(--look-panel-radius);
		border-end-start-radius: var(--look-panel-radius);
		border-start-end-radius: calc(var(--look-panel-radius) + var(--look-gap));
		border-end-end-radius: calc(var(--look-panel-radius) + var(--look-gap));
		overflow: clip;
		box-shadow: -10px 0 24px var(--look-shade);
	}
	[data-stack-column]:first-child { box-shadow: none; }

	/* Titles: large and bold, as a page heading. */
	:has(> [data-coding-start-places]) > h2 {
		font-size: 2rem;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}
	[data-coding-session-header] [data-coding-title] { font-weight: 700; letter-spacing: -0.01em; }

	/* The message box: a large rounded white card with a round send button. */
	[data-composer] [data-composer-field],
	[data-composer] [data-composer-field]:hover:not([data-disabled]) {
		--composer-radius: 1.375rem;
		background: var(--look-field);
		border-color: var(--look-hairline);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.04), 0 6px 18px rgb(0 0 0 / 0.06);
	}
	[data-composer-field] [data-icon-button],
	[data-composer-field] [data-icon-button]::before { border-radius: 999px; }
	[data-composer-send]:not([data-disabled]) { color: var(--look-on-action); }
	[data-composer-send][data-disabled] { color: var(--look-idle-on-action); opacity: 1; }
	[data-composer-send]::before,
	[data-composer-send]:active::before { background: var(--look-action); }
	[data-composer-send]:hover:not([data-disabled])::before { background: var(--look-action-hover); }
	[data-composer-send] { margin: 0 0.25rem 0.25rem 0; }
	[data-composer-attach] { margin-block-end: 0.25rem; }
	[data-composer-send][data-disabled]::before { background: var(--look-idle-action); }

	/* What the person said: a rounded gray card. */
	[data-transcript-user] > [class*="message-module_bubble"] {
		border-radius: 1.125rem;
		background: var(--semantic-color-background-fill-secondary);
	}

	/* Code: a rounded block. */
	[data-code-snippet][data-variant="block"] { border-radius: 0.875rem; }

	code:not(pre *) { border-radius: 0.375rem; }

	/* Tabs: the open one is a pill, with no line above or below. */
	[data-pane-tabs] { --tab-edge: transparent; background: transparent; }
	[data-pane-tab], [data-pane-tab] > button { background: transparent; box-shadow: none; }
	[data-pane-tab]::before, [data-pane-tab]::after,
	[data-pane-tab] > button::before, [data-pane-tab] > button::after { background: transparent; box-shadow: none; border-color: transparent; }
	[data-pane-tabs]:not([data-pane-solo]) [data-pane-tab][data-active] [data-pane-title] {
		padding: 0.25rem 0.625rem;
		margin-inline: -0.625rem;
		border-radius: 999px;
		background: var(--semantic-color-background-fill-ghost-neutral-active);
	}

	/* Stacked tabs in the title bar: pills on the frame. */
	[data-stack-tab] { border-radius: 999px; }

	/* The same tabs on a phone. */
	[data-coding-strip] { --edge: transparent; background: transparent; }
	[data-coding-strip] [data-coding-chip][data-active]::before { border-color: transparent; }

	/* The title bar holds the tabs: no taller than they need. */
	[data-title-bar][data-top-bar="desktop"] { --semantic-dimension-size-top-navigation: 2.75rem; }

	/* The account's name reads as text, not as a link. */
	[data-account] { color: var(--semantic-color-text-primary); }
}
}
`;
