# Pi Roam Starter Kit

Pi Roam opens as one conversation. Real work is rarely one conversation: you read one chat while you write in another.
This kit takes you from nothing to several chats side by side, adding one thing at a time, so you always know what
changed and how to undo it.

It's free and needs no sign-up here. You need a Mac, Linux or Windows computer and an account with a model provider,
which may charge you.

![Three chats stacked side by side in Pi Roam, with their titles on the spines](starter-kit/stacked.png)

**The path:** [get Pi Roam running](#1-get-pi-roam-running) → [make it safe to play with](#2-make-it-safe-to-play-with)
→ [add stacked tabs](#3-add-stacked-tabs) → [choose what else you want](#4-choose-what-else-you-want)

## 1. Get Pi Roam running

[Pi Roam](https://pi.dev/roam) is Earendil's open-source workspace for AI agents. It runs on your computer and opens in a
browser. It's an alpha, so expect changes.

| Computer | How to get it |
| --- | --- |
| Mac | The app from [pi.dev/download](https://pi.dev/download), or the command below |
| Linux | `curl -fsSL https://pi.dev/roam/install.sh \| sh` |
| Windows | `powershell -c "irm https://pi.dev/roam/install.ps1 \| iex"` |

These come from Earendil's [download page](https://pi.dev/download), which is the place to check if one has changed.

With the command line version, run `pi-roam` and open the link it prints. Then connect a model provider and send one
message. **Get an answer before you add any plugin.** If something breaks later, you'll know it wasn't the setup.

Pistackio needs Pi Roam 1.12 or newer. `pi-roam status` shows your version.

## 2. Make it safe to play with

A plugin and an agent are different risks, so they need different habits.

**An agent can do what you can do.** Earendil says it plainly: "Agents run with full access to the machines they work
on," and "We don't ship sandboxing yet" ([announcement](https://earendil.com/posts/pi-roam/)).

- Start in a practice folder with nothing private in it, not your home folder.
- Keep work you care about in Git or backed up, so a bad edit is a small problem.
- Don't invite anyone yet. A person who can message your agent can ask it to do things on your computer.

**A plugin's server code can read all of your Pi's data.** Pi Roam says so before each install.

- Read the plugin's page first, and add one at a time.
- Know the way back before you go in: `pi-roam plugin off <name>`.

## 3. Add stacked tabs

Start with this one. It has no server code and sends nothing anywhere. In a terminal, with
[Git](https://git-scm.com) installed:

```sh
cd ~
git clone https://github.com/astreos108/pistackio
pi-roam plugin install ./pistackio/plugins/tabs
```

Answer `y`, then reload the page. Pi Roam runs the plugin from that folder, so keep it where it is.

**No `pi-roam` command?** After the `git clone`, open Settings (the gear) in Pi Roam, then **Plugins → Add plugin**. Enter
`~/pistackio/plugins/tabs`, press **Look up**, then **Install**.

**Try it now:** open three chats. Each gets a tab. Press the two-column button at the top right, and they stand side by
side. Press a spine to bring that chat forward, and press the button again to go back.

![Three chats as tabs, with the stack button at the top right](starter-kit/tabs.png)

If you don't like it, take it out from the same place you installed it. Your chats stay:

```sh
pi-roam plugin remove ./pistackio/plugins/tabs
```

## 4. Choose what else you want

Each plugin works without the others. Ask what is slowing you down, then add that one.

| If you think… | Add | Know first |
| --- | --- | --- |
| "I keep losing my place between chats" | [Stacked tabs](../plugins/tabs) | You have it from step 3 |
| "I can't find my chats, or I hit my plan's limit without warning" | [Sidebar and limits](../plugins/sidebar) | Replaces Pi Roam's sidebar and changes its look. The limits need the `claude`, `codex` or `agy` command, signed in |
| "I already use OpenFactory and want its models here" | [OpenFactory picker](../plugins/openfactory) | Optional and experimental. Read the part below |

```sh
pi-roam plugin install ./pistackio/plugins/sidebar
```

![The same chats with the sidebar plugin; no plan is connected on this test computer](starter-kit/with-sidebar.png)

### The OpenFactory picker is for people who already use OpenFactory

Skip it if you don't. It needs [OpenFactory](https://www.npmjs.com/package/@agentlylabs/openfactory) 1.17 with accounts
set up. Its agents can edit files in the chat's folder without asking, and every message uses your own plan. It relies
on OpenFactory's internal code, so an update can break it. [Its page](../plugins/openfactory) covers this and each
company's terms.

### Want all three at once?

In Pi Roam, open Settings (the gear), then **Plugins → Add plugin**, and paste `https://github.com/astreos108/pistackio`.
**This turns on all three, the OpenFactory picker included.** Use the switches to turn off what you don't want.

![The Plugins page after installing all three, with a switch for each](starter-kit/plugins-page.png)

Use this way or the folders from step 3, not both. Pi Roam refuses a second copy of the same plugin.

## When something goes wrong

| What you see | What to do |
| --- | --- |
| `pi-roam: command not found` | Open a new terminal. If that doesn't help, add the folder the installer named to your PATH. Or use the Plugins page, as in step 3 |
| `not interactive: add --yes` | The command can't ask you to confirm, for example inside a script. Run it in a terminal, or add `--yes` once you've read what it installs |
| `"pistackio.tabs" is also claimed by …` | You have it from a folder and from GitHub. Remove one with `pi-roam plugin remove <source>`. `pi-roam plugin list` shows both names |
| Installed, but nothing changed | Reload the page. Then check that `pi-roam plugin list` says `on` |
| No tabs on a phone | That's intended. Small windows keep Pi Roam's own bar |
| "No model found" in the model picker | The OpenFactory picker is on but found no OpenFactory, and Pi Roam has no provider of its own. Connect a provider, or turn it off: `pi-roam plugin off pistackio.openfactory` |
| Limits say "Not installed" or "Signed out" | That company's command isn't on this computer or isn't signed in. The rest of the sidebar still works |
| An "OpenFactory" row stays in Settings after you remove the picker | It's left over and does nothing. Pi Roam doesn't let you delete it |
| Something else | Turn plugins off one at a time. `pi-roam paths` shows where the log is. Then [open an issue](https://github.com/astreos108/pistackio/issues) with your Pi Roam version, your system and the error |

**To update** plugins installed from the folder, run `git pull` inside `pistackio`, then `pi-roam apply`. If you added
the GitHub address, use **Plugin updates** on the Plugins page.

## Good things other people made

A short list on purpose. Each one is public, was updated in December 2026, and was picked by reading its page. **The plugins
here haven't been run with Pistackio**, so add them one at a time.

**Learn**

- [How to build a shared app with Pi Roam](https://flaviocopes.com/pi-roam/) by Flavio Copes. The best next step: you
  build a small packing-list app and open it on your phone.
- [Awesome Pi Roam](https://github.com/mikeyobrien/awesome-pi-roam) by mikeyobrien. Walkthroughs and plugins sorted by
  the job they do.
- [Writing a plugin](https://github.com/earendil-works/pi/blob/main/apps/roam/docs/writing-plugins.md) by Earendil. For
  when you want to make your own.

**Add**

- [Bash approvals](https://github.com/badlogic/pi-roam-approvals) by Mario Zechner. Holds an agent's command until you say
  yes. Its author calls it an example, and its rules are "a convenience, not a sandbox".
- [Automation](https://github.com/badlogic/pi-roam-automation) by Mario Zechner. Wakes a chat on a timer, for reminders and
  regular checks.
- [Annotations](https://github.com/rolandkakonyi/pi-roam-annotations) by Roland Kákonyi. Comment on several passages of an
  answer and send them together.
- [Threads](https://github.com/dbachelder/pi-roam-threads) by dbachelder. Sorts chats by which ones need you. It replaces
  the sidebar too, so use it **or** Pistackio's sidebar, not both.

**Find more:** the [Pi Roam Directory](https://github.com/exomoon0/pi-roam-directory) by exomoon0 lists over 900 plugins.

## What was tested

On December 28, 2026, on Linux with Pi Roam 1.12.0 from npm and a stand-in model: installing the tabs alone, the tabs with
the sidebar, and all three, from the terminal and the Plugins page; stacking; turning plugins off; and removing them.

**Not tested for this guide:** the Mac app, Windows, Earendil's install scripts, phones, and answers through OpenFactory. If you
try one, [tell me how it went](https://github.com/astreos108/pistackio/issues), including when it just works.

## Credits

Pi Roam is made by [Earendil](https://earendil.com). The plugins above belong to their authors, and neither they nor
Earendil endorse this kit. The sliding tabs are inspired by [Obsidian](https://obsidian.md)'s stacked tabs. Pistackio and
this guide are by [Prasanjit](https://x.com/theprasanjit), under the [MIT license](../LICENSE).

If this saved you some time, a star helps other people find it. If it didn't, an issue helps me fix it.
