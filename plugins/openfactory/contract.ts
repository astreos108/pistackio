// OpenFactory as a model provider of Pi Roam: one per Pi, made by the plugin. Its models are OpenFactory's presets and
// the models of its Codex and Claude accounts.

import { arr, int, obj, opt, type Static, str } from "@earendil-works/pi-roam/v1";
import { ModelProvider, type ProviderTypeId } from "@earendil-works/pi-roam/v1/providers";
import { openfactoryPlugin } from "./plugin.ts";

/** The model provider: seeded, so nothing has to be added by hand. */
export const OpenFactoryModels = openfactoryPlugin.thing("models", {
	implements: ModelProvider,
	version: 1,
	seed: { name: "OpenFactory", input: {} },
	input: obj({}),
	ticks: {},
});

/** The provider's name, which the picker also knows its rows by. */
export const PROVIDER_NAME = "OpenFactory";

/** The provider's id and the API of its models, as pi-ai's models carry them. */
export const PROVIDER_TYPE = "openfactory" as ProviderTypeId;

/** What OpenFactory offered when it was last asked: the choices (`choices.ts`), when, and why there are none. */
export const Offer = obj({ choices: arr(obj({ id: str(), name: str() })), at: int(), problem: opt(str()) });

/** What OpenFactory offered when it was last asked (see the schema). */
export type Offer = Static<typeof Offer>;

/** The request's environment value that carries this device's id: OpenFactory runs nowhere else. */
export const DEVICE_ENV = "OPENFACTORY_PICKER_DEVICE";
