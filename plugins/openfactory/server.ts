// OpenFactory's model provider on the server: what OpenFactory offers, kept between starts and asked again while the
// provider is in use. No key and no sign-in: OpenFactory's own accounts answer.

import {
	BACKGROUND_CONTEXT,
	constant,
	defineFacet,
	type EpochMs,
	type IdOf,
	invalid,
	method,
	reportError,
	ThingId,
} from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import {
	DEFAULT_PROMPT_CACHE,
	type ModelCatalog,
	type ModelInfo,
	type ModelsRefreshedAt,
} from "@earendil-works/pi-roam/v1/providers";
import { OneThing, thingServer } from "@earendil-works/pi-roam/v1/server";
import { ModelDefinitions, ModelRows, modelInfo, modelRows } from "@earendil-works/pi-roam/v1/server/providers";
import { choicesOf } from "./choices.ts";
import { DEVICE_ENV, Offer, OpenFactoryModels, PROVIDER_NAME, PROVIDER_TYPE } from "./contract.ts";
import { messages } from "./messages.ts";
import { definitionOf } from "./models.ts";
import { list } from "./openfactory.ts";
import { openfactoryPlugin } from "./plugin.ts";

/** What OpenFactory offered last. */
const Offered = openfactoryPlugin.thingValue(OpenFactoryModels, "offered", {
	version: 1,
	schema: Offer,
	empty: { choices: [], at: 0 },
});

/** The provider's models as rows, for its `models` list. */
const Models = openfactoryPlugin.local("model-rows", {
	version: 1,
	params: { thing: ThingId },
	members: { rows: ModelRows, refresh: method() },
});

/** How long an answer stands before OpenFactory is asked again. */
const KEEP_MS = 10 * 60_000;

/** When OpenFactory was last asked. */
let askedAt = 0;

export default defineFacet((host, self) => {
	host.serve(Models, ({ thing }, object) => {
		// The params are the provider's own id: only its object asks for this one.
		const offered = Offered.at(object, thing as IdOf<typeof OpenFactoryModels>);
		return {
			rows: modelRows(
				object,
				object.derive([offered.value], ([{ choices }]): ModelInfo[] =>
					choices.map(({ id, name }) => modelInfo(definitionOf(id, name))),
				),
			),
			refresh: async (ctx) => {
				askedAt = Date.now();
				try {
					const choices = choicesOf(await list());
					await offered.update(() => ({ choices, at: Date.now() }), ctx);
				} catch (error) {
					// The choices stand: OpenFactory may only be busy, and a chat on one of them says itself what is wrong.
					const problem = error instanceof Error ? error.message : String(error);
					await offered.update((before) => ({ ...before, problem }), ctx);
				}
				return null;
			},
		};
	});
	thingServer(host, OpenFactoryModels, {
		values: [Offered],
		implement: ({ thing, self: object }) => {
			const offered = Offered.at(object, thing);
			const models = object.get(Models, { thing });
			// Asked again while someone uses the provider, never on a clock of its own.
			const refreshSoon = () => {
				if (Date.now() - askedAt < KEEP_MS) return;
				askedAt = Date.now();
				models.refresh(BACKGROUND_CONTEXT).catch((error: unknown) => {
					reportError("pistackio.openfactory: listing OpenFactory's models", error, BACKGROUND_CONTEXT);
				});
			};
			refreshSoon();
			return {
				info: object.derive([offered.value], ([{ problem, choices }]) => ({
					providerType: PROVIDER_TYPE,
					providerName: PROVIDER_NAME,
					method: "oauth" as const,
					status: "signedIn" as const,
					catalog: (problem === undefined || choices.length > 0
						? { kind: "listed" }
						: { kind: "failed", message: messages.message("cannotList"), details: problem }) as ModelCatalog,
				})),
				// Read whole: a few dozen models.
				models: object.list("models", models.rows).value,
				authorize: async (_args, ctx) => {
					refreshSoon();
					const device = await ctx.get(OneThing, { kind: ThisDevice.name });
					return { auth: { apiKey: "none" }, env: { [DEVICE_ENV]: device.thing.value } };
				},
				signInAgain: async () => {
					throw invalid("args", "pistackio.openfactory: OpenFactory signs in to its accounts itself", {
						message: messages.message("nothingToSignIn"),
					});
				},
				modelsRefreshedAt: object.derive(
					[offered.value],
					([{ at }]): ModelsRefreshedAt =>
						at === 0 ? { kind: "never" } : { kind: "refreshed", at: at as EpochMs },
				),
				refreshModels: async (_args, ctx) => {
					await models.refresh(ctx);
					return null;
				},
				// Nothing is cached by Pi Roam: the agents keep their own conversations.
				promptCache: constant({ ...DEFAULT_PROMPT_CACHE, warm: false }),
				setPromptCache: async () => ({ ...DEFAULT_PROMPT_CACHE, warm: false }),
			};
		},
	});
	self.contribute(ModelDefinitions, [
		{ kind: OpenFactoryModels.name, definition: async (_thing, model) => definitionOf(model) },
	]);
});
