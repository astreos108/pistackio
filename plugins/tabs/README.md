# Stacked tabs

Every chat and project you open in Pi Roam gets a tab. Press one button and the tabs stand side by side, sliding over
each other like Obsidian's stacked tabs, so you can read one chat while you write in the next.

## Use it

- **Open** a chat or a project, and it gets a tab beside the one you came from. **+** starts a new chat.
- **Stack** the tabs with the button at the right end of the title bar. Press it again for one tab at a time.
- **Move between** stacked tabs by pressing a tab, a spine (the turned title at a column's edge) or anywhere in a
  column. You can also scroll sideways.
- **Reorder** tabs by dragging them.
- **Close** a tab with its × or a middle click. The chat itself stays where it was.

Two or more columns share the window while each has room to be read. After that they overlap, and every spine stays in
sight. Your open tabs are remembered on each device. On a phone-sized window Pi Roam looks as it always does.

## Good to know

- It draws Pi Roam's title bar. If another plugin replaces the title bar too, Pi Roam uses only one of them.
- Sidebar and theme plugins work alongside it.
- It keeps no data on the server, sends nothing anywhere and has no dependencies of its own.

## The files

| File | What it holds |
| --- | --- |
| `tabs.ts` | The rules for tabs and column widths, with no page code |
| `open-tabs.ts` | Which tabs are open, and which one is shown |
| `tab-strip.tsx` | The tabs in the title bar |
| `stack.tsx` | The stacked columns |
| `main-area.ts` | Finds the part of the page the columns fill |
