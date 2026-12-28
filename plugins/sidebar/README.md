# Sidebar and limits

A sidebar for Pi Roam that keeps pinned projects and chats at the top and shows what your Claude, Codex and Antigravity
plans have left. It also gives Pi Roam a new look: a near-black frame with the chats floating on it as soft, rounded
panels, bold titles, rounded cards, pill-shaped tags and one warm red for what's selected.

![The sidebar with pinned items, projects, chats and the limits box](docs/sidebar.png)

## The sidebar

From top to bottom:

- **New chat** and **Search**
- **Pinned**, for projects and chats. Open the ⋯ menu on a row and choose Pin.
- **Projects** and **Chats**
- **Your own plans**, the limits box
- **Archive**

A section that another plugin adds with an order between 11 and 49 shows between Pinned and Projects.

## The limits box

Each account has two rings: the outer ring is your week, the inner one is your 5 hours. They turn yellow under 50% left
and orange at 20% or less. Press a row to see when each limit resets.

The numbers come from each company's own command line tool on your computer, every five minutes while the page is open:

| Account | What it runs |
| --- | --- |
| Claude | `claude auth status` and `claude -p /usage` |
| ChatGPT | `codex login status` and `codex app-server` |
| Antigravity | `agy login --status` and `agy usage` |

It sends no prompt, uses no API key, and never reads or copies your sign-ins. Only the owner of the Pi sees the box.
An account whose tool is missing or signed out says so in its row. To stop asking Antigravity, set `ASK_ANTIGRAVITY` to
`false` in `read-limits.ts` and run `pi-roam apply`.

## Good to know

- It replaces Pi Roam's sidebar. If another plugin does too, Pi Roam uses only one of them.
- The look applies to all of Pi Roam and follows its Light, Dark and System setting. The frame (the sidebar and the
  title bar) is dark in both; the panels are warm off-white in Light and charcoal in Dark. Colors, fonts, corner sizes
  and the gap between panels are at the top of `look.ts`.
- With stacked tabs on, each column is its own panel.
- Claude's numbers are read from the words its tool prints. If those words change, the row says "Couldn't read" until
  the plugin is updated.
- It was made on Pi Roam 1.12.0 for macOS and Linux. It hasn't been tried on Windows.

This is an unofficial plugin. Claude, ChatGPT, Codex and Antigravity belong to their companies, which haven't endorsed
it.
