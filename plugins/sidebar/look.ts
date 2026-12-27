// The look itself: one stylesheet over Pi Roam's own design tokens, with a few rules for shapes the tokens don't reach.
// Rules find elements by Pi Roam's data attributes, which its docs and tests name. The few that need a class match part
// of its name; if an update renames one, that detail goes back to Pi Roam's look and nothing else changes.

/** Colors of the dark look: a near-black sidebar, a dark gray page, lighter gray fills, white for the main action. */
const DARK = `
	--look-sidebar: #181818;
	--look-action: #ffffff;
	--look-action-hover: #e3e3e3;
	--look-on-action: #0d0d0d;
	--look-idle-action: #4a4a4a;
	--look-idle-on-action: #a6a6a6;
	--look-field: #303030;
	--look-hairline: rgb(255 255 255 / 0.08);
	--semantic-color-background-canvas: #212121;
	--semantic-color-background-surface: #2a2a2a;
	--semantic-color-background-fill-secondary: #303030;
	--semantic-color-background-fill-secondary-hover: #383838;
	--semantic-color-background-fill-secondary-active: #424242;
	--semantic-color-background-fill-ghost-neutral-hover: rgb(255 255 255 / 0.06);
	--semantic-color-background-fill-ghost-neutral-active: rgb(255 255 255 / 0.1);
	--semantic-color-background-fill-ghost-hover: rgb(255 255 255 / 0.06);
	--semantic-color-background-fill-ghost-active: rgb(255 255 255 / 0.1);
	--semantic-color-background-fill-primary: #ffffff;
	--semantic-color-background-fill-primary-hover: #e3e3e3;
	--semantic-color-background-fill-primary-active: #cdcdcd;
	--semantic-color-text-on-primary-fill: #0d0d0d;
	--semantic-color-text-primary: #ececec;
	--semantic-color-text-secondary: #afafaf;
	--semantic-color-text-link: #7ab7ff;
	--semantic-color-text-information: #7ab7ff;
	--semantic-color-border-edge: rgb(255 255 255 / 0.08);
	--semantic-color-border-secondary: rgb(255 255 255 / 0.1);
	--semantic-color-background-fill-selected: #339cff;
	--semantic-color-background-fill-selected-hover: #52abff;
	--semantic-color-background-fill-selected-active: #1f8cf2;
	--semantic-color-border-information: #339cff;
	--semantic-color-focus-ring: #339cff;
	--semantic-color-focus-halo: rgb(51 156 255 / 0.5);
	--semantic-shadow-popup: 0 8px 28px rgb(0 0 0 / 0.4);
`;

/** Colors of the light look. */
const LIGHT = `
	--look-sidebar: #f9f9f9;
	--look-action: #0d0d0d;
	--look-action-hover: #2f2f2f;
	--look-on-action: #ffffff;
	--look-idle-action: #d9d9d9;
	--look-idle-on-action: #ffffff;
	--look-field: #ffffff;
	--look-hairline: rgb(0 0 0 / 0.1);
	--semantic-color-background-canvas: #ffffff;
	--semantic-color-background-surface: #ffffff;
	--semantic-color-background-fill-secondary: #f4f4f4;
	--semantic-color-background-fill-secondary-hover: #ececec;
	--semantic-color-background-fill-secondary-active: #e3e3e3;
	--semantic-color-background-fill-ghost-neutral-hover: rgb(0 0 0 / 0.045);
	--semantic-color-background-fill-ghost-neutral-active: rgb(0 0 0 / 0.08);
	--semantic-color-background-fill-ghost-hover: rgb(0 0 0 / 0.045);
	--semantic-color-background-fill-ghost-active: rgb(0 0 0 / 0.08);
	--semantic-color-background-fill-primary: #0d0d0d;
	--semantic-color-background-fill-primary-hover: #2f2f2f;
	--semantic-color-background-fill-primary-active: #424242;
	--semantic-color-text-on-primary-fill: #ffffff;
	--semantic-color-text-primary: #0d0d0d;
	--semantic-color-text-secondary: #5d5d5d;
	--semantic-color-text-link: #0b66c3;
	--semantic-color-text-information: #0b66c3;
	--semantic-color-border-edge: rgb(0 0 0 / 0.08);
	--semantic-color-border-secondary: rgb(0 0 0 / 0.1);
	--semantic-color-background-fill-selected: #0a7cff;
	--semantic-color-background-fill-selected-hover: #006be3;
	--semantic-color-background-fill-selected-active: #005bc4;
	--semantic-color-border-information: #0a7cff;
	--semantic-color-focus-ring: #0a7cff;
	--semantic-color-focus-halo: rgb(10 124 255 / 0.35);
	--semantic-shadow-popup: 0 8px 28px rgb(0 0 0 / 0.14);
`;

const FONT = `ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif`;
const MONO = `ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`;

/** The whole look, as the text of one stylesheet. */
export const LOOK = `
:root, :root[data-color-scheme="light"] {${LIGHT}}
@media (prefers-color-scheme: dark) { :root:not([data-color-scheme]) {${DARK}} }
:root[data-color-scheme="dark"] {${DARK}}

:root {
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
	/* Sidebar: its own shade in place of the line beside it. */
	[data-coding-sidebar] {
		--semantic-color-background-canvas: var(--look-sidebar);
		--semantic-color-text-secondary: var(--semantic-color-text-primary);
		background: var(--look-sidebar);
		border-color: transparent;
	}
	[data-coding-sidebar] [class*="_rail_meta"] { opacity: 0.6; }
	[data-coding-sidebar] [class*="sidebar-module_footer"], [data-coding-rail-foot] { border-color: transparent; }
	[data-coding-splitter]:not(:hover, :focus-visible, :active) { background: transparent; }
	[data-coding-row][aria-current="page"] { font-weight: 400; }
	[data-coding-rail-actions] [data-icon-start] { font: var(--semantic-typography-ui-secondary); }

	/* The message box: a large rounded field with a round send button. */
	[data-composer] [data-composer-field],
	[data-composer] [data-composer-field]:hover:not([data-disabled]) {
		--composer-radius: 1.625rem;
		background: var(--look-field);
		border-color: var(--look-hairline);
		box-shadow: 0 2px 10px rgb(0 0 0 / 0.06);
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

	/* A new chat: a larger, lighter question. */
	:has(> [data-coding-start-places]) > h2 { font-size: 1.75rem; font-weight: 400; line-height: 1.3; }

	/* What the person said: a soft bubble. */
	[data-transcript-user] > [class*="message-module_bubble"] { border-radius: 1.375rem; }

	/* Code: a rounded block. */
	[data-code-snippet][data-variant="block"] { border-radius: 1rem; }

	code:not(pre *) { border-radius: 0.3rem; }

	/* Tabs: the open one is a pill, with no line above or below. */
	[data-pane-tabs] { --tab-edge: transparent; background: transparent; }
	[data-pane-tab], [data-pane-tab] > button { background: transparent; box-shadow: none; }
	[data-pane-tab]::before, [data-pane-tab]::after,
	[data-pane-tab] > button::before, [data-pane-tab] > button::after { background: transparent; box-shadow: none; border-color: transparent; }
	[data-pane-tabs]:not([data-pane-solo]) [data-pane-tab][data-active] [data-pane-title] {
		padding: 0.25rem 0.625rem;
		margin-inline: -0.625rem;
		border-radius: 0.5rem;
		background: var(--semantic-color-background-fill-ghost-neutral-active);
	}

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
