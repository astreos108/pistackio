// The model picker around OpenFactory, in place of Pi Roam's own wherever a model is chosen. It lists OpenFactory's
// presets and its Codex and Claude models; Pi Roam's own models are one press away at the list's foot, and are listed at
// once where OpenFactory has none.

import { announce, Dropdown, SearchableDropdown, Skeleton } from "@earendil-works/elanor-react";
import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import { useMessages, usePopup, ValueRow } from "@earendil-works/pi-roam/v1/web";
import type { ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { useImperativeHandle, useMemo, useRef, useState } from "react";
import { PROVIDER_NAME } from "./contract.ts";
import { chosenOf, isOpenFactory, type Listed, listed, matches } from "./groups.ts";
import { messages } from "./messages.ts";
import styles from "./picker.module.css";

/** The level a model starts with when the choice had none. */
const FIRST_LEVEL: ModelChoice["thinking"] = "medium";

type Variant = NonNullable<ModelPickerProps["variant"]>;

/** The picker (see the file's head). */
export function OpenFactoryPicker(props: ModelPickerProps) {
	const { t } = useMessages(messages);
	const { models, value, onChange, variant = "field" } = props;
	const names = useMemo(
		() => ({ presets: t("presets"), codex: t("codex"), claude: t("claude"), antigravity: t("antigravity") }),
		[t],
	);
	const chosen = useMemo(() => chosenOf(models ?? [], value, names), [models, value, names]);
	if (models === undefined) return <Skeleton>{t("loading")}</Skeleton>;
	const levels = value === null ? [] : (chosen?.info.thinkingLevels ?? []);
	const label = <Label chosen={chosen} value={value} />;
	const level =
		value !== null && levels.length > 1 ? (
			onChange === undefined ? (
				<span className={styles.text}>{value.thinking}</span>
			) : (
				<Levels levels={levels} onChange={onChange} value={value} variant={variant} />
			)
		) : null;
	const model =
		onChange === undefined ? (
			<span className={styles.text}>{label}</span>
		) : (
			<Models {...props} label={label} models={models} names={names} onChange={onChange} variant={variant} />
		);
	if (variant === "ghost")
		return (
			<>
				{model}
				{level}
			</>
		);
	if (variant === "rows")
		return (
			<>
				<ValueRow control={model} label={t("model")} />
				{level === null ? null : <ValueRow control={level} label={t("thinkingLevel")} />}
			</>
		);
	return (
		<fieldset aria-label={t("model")} className={styles.picker}>
			{model}
			{level}
		</fieldset>
	);
}

/** The chosen model's name with whose it is, or what there is to say instead. */
function Label({ chosen, value }: { readonly chosen: Listed | undefined; readonly value: ModelChoice | null }) {
	const { t } = useMessages(messages);
	if (value === null) return t("chooseModel");
	// A preset's name says its model; whose it is reads better than "Presets".
	const of = chosen?.group === t("presets") ? PROVIDER_NAME : (chosen?.group ?? t("notAvailable"));
	return (
		<span className={styles.label}>
			<span className={styles.name}>{chosen?.info.name ?? value.model}</span>
			<span className={styles.of}>{of}</span>
		</span>
	);
}

/** Elanor's trigger look for the picker's. */
function look(variant: Variant) {
	return variant === "field"
		? ({ variant: "default", density: "default" } as const)
		: ({ variant: "ghost", density: "compact" } as const);
}

/** The model's trigger and its list. */
function Models({
	models,
	value,
	onChange,
	onNone,
	returnFocus,
	variant,
	label,
	names,
	ref,
}: ModelPickerProps & {
	readonly models: NonNullable<ModelPickerProps["models"]>;
	readonly onChange: (choice: ModelChoice) => void;
	readonly variant: Variant;
	readonly label: React.ReactNode;
	readonly names: Parameters<typeof listed>[2];
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const trigger = useRef<HTMLButtonElement>(null);
	const [query, setQuery] = useState("");
	const [showAll, setShowAll] = useState(false);
	const connected = models.some((rows) => isOpenFactory(rows) && rows.models.length > 0);
	const others = models.some((rows) => !isOpenFactory(rows) && rows.models.length > 0);
	const all = useMemo(() => listed(models, showAll || !connected, names), [models, showAll, connected, names]);
	const found = useMemo(() => all.filter((each) => matches(each, query.trim())), [all, query]);
	const groups = useMemo(() => [...Map.groupBy(found, ({ group }) => group)], [found]);
	const same = (a: Listed, b: Listed) => a.provider === b.provider && a.info.model === b.info.model;
	const selected =
		all.find(({ provider, info }) => provider === value?.provider && info.model === value.model) ?? null;
	const opened = (open: boolean) => {
		if (!open) return;
		setQuery("");
		setShowAll(false);
	};
	useImperativeHandle(ref, () => ({
		open: () => {
			opened(true);
			popup.onOpenChange(true);
		},
	}));
	return (
		<SearchableDropdown.Root
			autoHighlight
			filteredItems={found}
			isItemEqualToValue={same}
			items={all}
			itemToStringLabel={(each: Listed) => each.info.name}
			onInputValueChange={setQuery}
			onOpenChange={(open, details) => {
				opened(open);
				popup.onOpenChange(open, details);
				// A pick, Escape or the trigger sends the focus where the composer wants it, once the list let go of it.
				if (!open && ["item-press", "escape-key", "trigger-press"].includes(details.reason))
					queueMicrotask(() => returnFocus?.());
			}}
			onValueChange={(next: Listed | null) => {
				if (next === null || (selected !== null && same(next, selected))) return;
				onChange({ provider: next.provider, model: next.info.model, thinking: value?.thinking ?? FIRST_LEVEL });
				if (returnFocus !== undefined && trigger.current !== null) announce(next.info.name, trigger.current);
			}}
			open={popup.open}
			value={selected}
		>
			<SearchableDropdown.Trigger
				{...look(variant)}
				aria-label={t("model")}
				className={variant === "field" ? styles.field : styles.ghost}
				data-openfactory-picker=""
				ref={trigger}
			>
				{label}
				{variant === "ghost" ? null : <SearchableDropdown.Icon />}
			</SearchableDropdown.Trigger>
			<SearchableDropdown.Portal>
				<SearchableDropdown.Positioner>
					<SearchableDropdown.Popup
						aria-label={t("chooseModel")}
						data-openfactory-models=""
						finalFocus={returnFocus === undefined ? undefined : () => false}
					>
						<SearchableDropdown.InputGroup>
							<SearchableDropdown.Input aria-label={t("search")} placeholder={t("search")} />
						</SearchableDropdown.InputGroup>
						{onNone === undefined ? null : (
							<button
								className={styles.foot}
								onClick={() => {
									onNone();
									popup.onOpenChange(false);
								}}
								type="button"
							>
								{t("noModel")}
							</button>
						)}
						<SearchableDropdown.Empty>{t("noneFound")}</SearchableDropdown.Empty>
						<SearchableDropdown.List>
							{groups.map(([group, each]) => (
								<SearchableDropdown.Group key={group}>
									<SearchableDropdown.GroupLabel>{group}</SearchableDropdown.GroupLabel>
									{each.map((model) => (
										<SearchableDropdown.Item key={`${model.provider} ${model.info.model}`} value={model}>
											{model.info.name}
											<SearchableDropdown.ItemIndicator />
										</SearchableDropdown.Item>
									))}
								</SearchableDropdown.Group>
							))}
						</SearchableDropdown.List>
						{connected && others ? (
							<button className={styles.foot} onClick={() => setShowAll(!showAll)} type="button">
								{t(showAll ? "showOpenFactory" : "showPi")}
							</button>
						) : null}
					</SearchableDropdown.Popup>
				</SearchableDropdown.Positioner>
			</SearchableDropdown.Portal>
		</SearchableDropdown.Root>
	);
}

/** The thinking level of a model that has several: Pi Roam's own models. */
function Levels({
	levels,
	value,
	onChange,
	variant,
}: {
	readonly levels: readonly ModelChoice["thinking"][];
	readonly value: ModelChoice;
	readonly onChange: (choice: ModelChoice) => void;
	readonly variant: Variant;
}) {
	const { t } = useMessages(messages);
	return (
		<Dropdown.Root
			onValueChange={(next) => {
				const level = levels.find((each) => each === next);
				if (level !== undefined && level !== value.thinking) onChange({ ...value, thinking: level });
			}}
			value={value.thinking}
		>
			<Dropdown.Trigger
				{...look(variant)}
				aria-label={t("thinkingLevel")}
				className={variant === "field" ? styles.field : styles.ghost}
			>
				{value.thinking}
				{variant === "ghost" ? null : <Dropdown.Icon />}
			</Dropdown.Trigger>
			<Dropdown.Portal>
				<Dropdown.Positioner>
					<Dropdown.Popup>
						<Dropdown.List>
							{levels.map((level) => (
								<Dropdown.Item key={level} value={level}>
									<Dropdown.ItemText>{level}</Dropdown.ItemText>
									<Dropdown.ItemIndicator />
								</Dropdown.Item>
							))}
						</Dropdown.List>
					</Dropdown.Popup>
				</Dropdown.Positioner>
			</Dropdown.Portal>
		</Dropdown.Root>
	);
}
