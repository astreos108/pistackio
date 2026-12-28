# Pistackio

Independent plugins for [Pi Roam](https://github.com/earendil-works/pi) that started with stacked tabs. Install all of
them, or take what you need.

![Four chats as stacked tabs, each sliding over the one before](docs/demo.gif)

**New to Pi Roam?** The free [Starter Kit](docs/starter-kit.md) takes you from nothing to stacked chats, one step at a time.

## Plugins

| Plugin | What it does |
| --- | --- |
| [Stacked tabs](plugins/tabs) | Gives every chat and project a tab, and stands the tabs side by side so they slide over each other |
| [Sidebar and limits](plugins/sidebar) | Pins projects and chats, shows what your Claude, ChatGPT and Antigravity plans have left, and gives Pi Roam a new look: a dark frame with your chats on soft, rounded panels |
| [OpenFactory picker](plugins/openfactory) | Sends your message to Codex, Claude or Antigravity through OpenFactory, on your own sign-ins. Read its page before you turn it on. |

## Install all

    pi-roam plugin install git:github.com/astreos108/pistackio

Or open Pi Roam's Plugins page, choose **Add plugin** and paste `https://github.com/astreos108/pistackio`. New plugins
arrive when you update. This turns on all three, the OpenFactory picker included. Turn off any you don't want:

    pi-roam plugin off pistackio.tabs
    pi-roam plugin off pistackio.sidebar
    pi-roam plugin off pistackio.openfactory

## Install one

Each folder in `plugins` works without the others. Download the repository and install only the folder you want:

    git clone https://github.com/astreos108/pistackio
    pi-roam plugin install ./pistackio/plugins/tabs

Pi Roam runs the plugin from that folder, so keep it where it is.

The plugins need Pi Roam 1.12 or newer. They change no Pi Roam files, so turning one off or removing it brings back what
was there before. The OpenFactory picker leaves an unused "OpenFactory" row in Settings.

## Work on it

    npm install --ignore-scripts
    npm run format
    npm run check
    npm test

A new plugin is a new folder in `plugins` with its own `plugin.json`, `package.json`, `README.md` and `CHANGELOG.md`.
Install your copy with `pi-roam plugin install <folder>`, and run `pi-roam apply` after each edit.

## License

MIT. Pistackio is unofficial. Pi Roam, OpenFactory, Claude, ChatGPT, Codex and Antigravity belong to their companies,
which haven't endorsed it.
