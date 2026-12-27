// The page's side: OpenFactory's provider in Settings, and the model picker built around its models.

import { Stack, Text } from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import {
	Components,
	componentOf,
	ErrorLine,
	RowList,
	SmartToyIcon,
	type ThingSettingsProps,
	thingPage,
	useAction,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { ModelPicker, ModelsRefreshedRow, ModelsRow } from "@earendil-works/pi-roam/v1/web/providers";
import { OpenFactoryModels } from "./contract.ts";
import { messages } from "./messages.ts";
import { OpenFactoryPicker } from "./picker.tsx";

const STATUS_READ = ["info"] as const;
const SETTINGS_READ = ["info", "models", "modelsRefreshedAt"] as const;

export default defineFacet((_host, self) => {
	thingPage(self, OpenFactoryModels, {
		title: messages.message("kindTitle"),
		icon: SmartToyIcon,
		views: [],
		configuration: true,
		status: { component: Status, read: STATUS_READ },
		settings: { component: SettingsPart, read: SETTINGS_READ },
	});
	self.contribute(Components, [componentOf(ModelPicker, OpenFactoryPicker, { replaces: true })]);
	self.contribute(Translations, messages.translations);
});

/** Whether OpenFactory was found. */
function Status({ held }: ThingSettingsProps<typeof OpenFactoryModels, typeof STATUS_READ>) {
	const { t } = useMessages(messages);
	return <Text>{t(held.data.info.catalog.kind === "listed" ? "connected" : "notConnected")}</Text>;
}

/** Its models, and Refresh for those who may. */
function SettingsPart({ held, readOnly }: ThingSettingsProps<typeof OpenFactoryModels, typeof SETTINGS_READ>) {
	const { t } = useMessages(messages);
	const { info, models, modelsRefreshedAt } = held.data;
	const refresh = readOnly ? undefined : held.can.manage?.refreshModels;
	const action = useAction(held.can.manage);
	return (
		<Stack align="stretch" gap="small">
			<Text>{t("setFor")}</Text>
			<RowList>
				<ModelsRow models={models.rows} providerName={info.providerName} />
				<ModelsRefreshedRow
					refresh={
						refresh === undefined
							? undefined
							: { run: () => void action.run((ctx) => refresh({}, ctx)), pending: action.pending }
					}
					refreshedAt={modelsRefreshedAt}
				/>
			</RowList>
			<ErrorLine text={action.error ?? (info.catalog.kind === "failed" ? info.catalog.details : undefined)} />
		</Stack>
	);
}
