// The limits panel: one line for each account with its initial in two rings, what is left of its five hours and its week,
// and when each limit starts again once the line is pressed. An account that gave no answer says why in its line; nothing is estimated.

import { IconButton } from "@earendil-works/elanor-react";
import { bool } from "@earendil-works/pi-roam/v1";
import { plugin, RefreshIcon, useAction, useHeld, useMessages, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import { Fragment, useEffect, useEffectEvent, useState } from "react";
import { Limits, PROVIDERS, type ProviderName } from "./contract.ts";
import { afterAnswer, headline, leftOf, planName, type Ring, type Shown } from "./headline.ts";
import { messages } from "./messages.ts";
import { WEEK } from "./parse-limits.ts";
import styles from "./rail.module.css";

/** Whether an account shows its every limit, kept on this device. */
const Open = plugin("pistackio.sidebar").pageSlot("limits-shown", {
	initial: false,
	stored: { version: 1, schema: bool() },
});

/** How often an open page asks again. */
const AGAIN_MS = 5 * 60_000;

/** How long after each failed call in a row the panel asks again; after the last, only at its usual turn. */
const RETRY_MS = [2_000, 5_000, 15_000, 30_000, 60_000];

/** What stands in an account's rings. The companies' logos are theirs, so a shared plugin doesn't carry them. */
const INITIALS: Readonly<Record<ProviderName, string>> = { claude: "C", codex: "G", antigravity: "A" };

const NO_READ = [] as const;

/** The panel, for the Pi's owner; nothing for anyone else (see the file's head). */
export function LimitsPanel() {
	const { t } = useMessages(messages);
	const hold = useHeld(Limits, {}, NO_READ);
	const limits = hold.kind === "ready" ? hold.held.plain : undefined;
	const action = useAction(hold.kind === "ready" ? hold.held : undefined);
	const [shown, setShown] = useState<Partial<Record<ProviderName, Shown>>>({});
	const [asking, setAsking] = useState(false);
	const [misses, setMisses] = useState(0);
	const ask = useEffectEvent(async (fresh: boolean, providers: readonly ProviderName[] = PROVIDERS) => {
		if (limits === undefined) return;
		setAsking(true);
		const missed = await Promise.all(
			providers.map(async (provider) => {
				const answer = await action.overlap((ctx) => limits.read({ provider, fresh }, ctx));
				setShown((before) => ({ ...before, [provider]: afterAnswer(before[provider], answer) }));
				return answer.kind !== "done";
			}),
		);
		setAsking(false);
		setMisses((before) => (missed.includes(true) ? before + 1 : 0));
	});
	useEffect(() => {
		if (limits === undefined) return;
		void ask(false);
		const timer = setInterval(() => {
			if (document.visibilityState === "visible") void ask(false);
		}, AGAIN_MS);
		// A page left in the background may have missed its turns.
		const seen = () => {
			if (document.visibilityState === "visible") void ask(false);
		};
		document.addEventListener("visibilitychange", seen);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", seen);
		};
	}, [limits]);
	// A call that never reached the server (its connection dropped, the Mac slept) is asked again soon, not at the next turn.
	useEffect(() => {
		const wait = RETRY_MS[misses - 1];
		if (wait === undefined) return;
		const timer = setTimeout(() => void ask(false), wait);
		return () => clearTimeout(timer);
	}, [misses]);
	if (hold.kind !== "ready") return null;
	const checked = Math.max(0, ...Object.values(shown).map(({ reading }) => reading?.at ?? 0));
	return (
		<section aria-label={t("limits")} className={styles.limits} data-look-limits="">
			<div className={styles.heading}>
				<span className={styles.limitsTitle}>{t("limits")}</span>
				<IconButton
					aria-label={t("refresh")}
					className={styles.quietButton}
					data-look-limits-refresh=""
					density="compact"
					disabled={asking}
					hierarchy="tertiary"
					onClick={() => void ask(true)}
					title={checked === 0 ? t("refresh") : `${t("refresh")}. ${t("checked", clock(checked))}`}
				>
					<RefreshIcon />
				</IconButton>
			</div>
			{PROVIDERS.map((provider) => (
				<Account key={provider} provider={provider} shown={shown[provider]} />
			))}
		</section>
	);
}

/** One account's line, and below it when each of its limits starts again once pressed. */
function Account({ provider, shown }: { readonly provider: ProviderName; readonly shown: Shown | undefined }) {
	const { t } = useMessages(messages);
	const [open, setOpen] = usePageSlot(Open, provider);
	const reading = shown?.reading;
	const name = planName(provider, t(provider), reading?.plan);
	const { inner, outer } = headline(reading?.state === "in" ? reading.limits : []);
	const rings = [inner, outer].filter((ring) => ring !== undefined);
	if (reading === undefined || rings.length === 0)
		return (
			<div className={styles.account} data-look-account={provider} title={shown?.error}>
				<Rings inner={inner} outer={outer} provider={provider} />
				<span className={styles.accountName}>{name}</span>
				<span className={styles.numbers}>
					{reading === undefined
						? t(shown === undefined || shown.misses < RETRY_MS.length ? "asking" : "offline")
						: t(reading.state === "in" ? "unread" : reading.state)}
				</span>
			</div>
		);
	return (
		<>
			<button
				aria-expanded={open}
				aria-label={`${t("details", name)}. ${rings.map((ring) => `${ring.limit.title}: ${t("left", ring.left)}`).join(", ")}`}
				className={styles.account}
				data-look-account={provider}
				onClick={() => setOpen(!open)}
				type="button"
			>
				<Rings inner={inner} outer={outer} provider={provider} />
				<span className={styles.accountName}>{name}</span>
				<span className={styles.numbers}>
					{rings.map((ring, at) => (
						<Fragment key={ring.limit.title}>
							{at === 0 ? null : " · "}
							<span className={ring.level === "low" ? styles.lowNumber : undefined}>{ring.left}%</span>{" "}
							{ring === inner ? t("fiveHours") : ring.limit.title === WEEK ? t("week") : ring.limit.title}
						</Fragment>
					))}
				</span>
			</button>
			{open ? (
				<ul className={styles.details}>
					{reading.limits.map((limit) => {
						const when = limit.resetsAt === undefined ? limit.resets : clock(limit.resetsAt);
						return (
							<li key={limit.title}>
								<span>{limit.title}</span>
								{rings.some((ring) => ring.limit === limit) ? null : <span>{t("left", leftOf(limit))}</span>}
								<span className={styles.reset}>{when === undefined ? t("noReset") : t("resets", when)}</span>
							</li>
						);
					})}
					{shown?.error === undefined ? null : (
						<li>
							<span className={styles.reset}>{t("lastRead", clock(reading.at))}</span>
						</li>
					)}
				</ul>
			) : null}
		</>
	);
}

/** An account's initial in its two rings: the week outside, the five hours inside, each as long as what is left. */
function Rings({
	inner,
	outer,
	provider,
}: {
	readonly inner: Ring | undefined;
	readonly outer: Ring | undefined;
	readonly provider: ProviderName;
}) {
	return (
		<span aria-hidden="true" className={styles.rings}>
			<svg aria-hidden="true" viewBox="0 0 28 28">
				<Arc of={outer} radius={12.75} />
				<Arc of={inner} radius={9.5} />
			</svg>
			<span className={styles.initial}>{INITIALS[provider]}</span>
		</span>
	);
}

/** One ring from the top, clockwise. An empty limit draws only the track. */
function Arc({ of, radius }: { readonly of: Ring | undefined; readonly radius: number }) {
	const circle = { cx: 14, cy: 14, r: radius, pathLength: 100 };
	return (
		<>
			<circle {...circle} className={styles.ringTrack} />
			{of === undefined || of.left === 0 ? null : (
				<circle {...circle} className={styles[of.level]} strokeDasharray={`${of.left} 100`} />
			)}
		</>
	);
}

/** `at` as a person reads it: the time today, the day too on another day. */
function clock(at: number): string {
	const date = new Date(at);
	const time = { hour: "numeric", minute: "2-digit" } as const;
	return date.toDateString() === new Date().toDateString()
		? date.toLocaleTimeString([], time)
		: date.toLocaleString([], { weekday: "short", ...time });
}
