// OpenFactory's model provider on a session's worker: the requests' code, and where each chat's turn works, noted right
// before its request.

import { contribute, defineFacet } from "@earendil-works/pi-roam/v1";
import { conversationKey } from "@earendil-works/pi-roam/v1/harness";
import { GenerationTask, hook, ProviderDoc } from "@earendil-works/pi-roam/v1/worker";
import { SessionHarness, thingHarness } from "@earendil-works/pi-roam/v1/worker/harness";
import { ModelProviderCode } from "@earendil-works/pi-roam/v1/worker/providers";
import { OpenFactoryModels } from "./contract.ts";
import { openfactoryPlugin } from "./plugin.ts";
import { openFactoryProvider, type Where } from "./stream.ts";

export default defineFacet((host, self) => {
	/** The turns about to be sent, by their conversation's provider session. */
	const turns = new Map<string, { readonly where: Where | undefined }>();
	self.contribute(ModelProviderCode, [
		{
			kind: OpenFactoryModels.name,
			load: async () =>
				openFactoryProvider({
					take: (session = "") => {
						const turn = turns.get(session);
						turns.delete(session);
						return turn;
					},
				}),
		},
	]);
	contribute(host, openfactoryPlugin.id("turns"), (object) => {
		const harness = object.registry(SessionHarness);
		thingHarness(object, OpenFactoryModels, () => ({
			hooks: [
				hook(GenerationTask, {
					beforeRequest: async (_request, api, context) => {
						const provider = await api.snapshot(ProviderDoc, api.conversationId, context);
						const where = await harness.value?.location(conversationKey(api.conversationId), context);
						if (provider !== undefined) turns.set(provider.sessionId, { where });
						return undefined;
					},
				}),
			],
		}));
	});
});
