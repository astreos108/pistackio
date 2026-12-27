// The plugin's texts people read.

import { openfactoryPlugin } from "./plugin.ts";

export const messages = openfactoryPlugin.messages({
	en: {
		kindTitle: "OpenFactory",
		connected: "Connected on this computer",
		notConnected: "Not connected",
		cannotList: "OpenFactory's models can't be listed.",
		setFor:
			"Runs Codex, Claude and Antigravity through OpenFactory with your own sign-ins. They can change files in the chat's folder.",
		nothingToSignIn:
			"OpenFactory leaves signing in to Codex, Claude and Antigravity themselves: run openfactory accounts.",
		model: "Model",
		chooseModel: "Choose a model",
		noModel: "No model",
		notAvailable: "Not available",
		loading: "Loading",
		search: "Search models",
		noneFound: "No model found",
		presets: "Presets",
		codex: "Codex",
		claude: "Claude",
		antigravity: "Antigravity",
		showPi: "Show Pi Roam's own models",
		showOpenFactory: "Show OpenFactory's models only",
		thinkingLevel: "Thinking level",
	},
	de: {
		kindTitle: "OpenFactory",
		connected: "Auf diesem Computer verbunden",
		notConnected: "Nicht verbunden",
		cannotList: "Die Modelle von OpenFactory lassen sich nicht auflisten.",
		setFor:
			"Führt Codex, Claude und Antigravity über OpenFactory mit deinen eigenen Anmeldungen aus. Sie können Dateien im Ordner des Chats ändern.",
		nothingToSignIn: "Codex, Claude und Antigravity melden sich selbst an: openfactory accounts ausführen.",
		model: "Modell",
		chooseModel: "Modell wählen",
		noModel: "Kein Modell",
		notAvailable: "Nicht verfügbar",
		loading: "Lädt",
		search: "Modelle suchen",
		noneFound: "Kein Modell gefunden",
		presets: "Voreinstellungen",
		codex: "Codex",
		claude: "Claude",
		antigravity: "Antigravity",
		showPi: "Eigene Modelle von Pi Roam zeigen",
		showOpenFactory: "Nur Modelle von OpenFactory zeigen",
		thinkingLevel: "Denkstufe",
	},
});
