"use client";

import { Button, Segmented } from "antd";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AccountApiError, startPassCheckout } from "@/components/account/accountApi";
import { AntTheme } from "@/components/pricing/AntTheme";
import { JourneyDial } from "@/components/pricing/JourneyDial";
import { usePriceEstimate } from "@/components/pricing/PriceEstimateProvider";
import { Icon, type IconName } from "@/components/ui/Icon";
import { IconTile } from "@/components/ui/IconTile";
import { checkoutErrors, freePlan, localPrice, usd } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import {
  choiceFromToken,
  fetchPacks,
  passFeatures,
  periodLabel,
  priceOfChoice,
  validFor,
  type PackCatalog,
  type PackGroup,
  type PassChoice,
} from "@/lib/passes";

/** Only a real checkout address is followed: https, nothing else. */
function isSafeCheckoutUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

type PassPlansProps = {
  /** Given on the account dashboard: how to get the signed-in person's token. Leave out on the public page. */
  account?: { getToken: () => Promise<string | null> };
};

type Status = "idle" | "loading" | "error";

/**
 * Journeys paid for once (FR-BIL-13): a period toggle, a slider for how many journeys, the price and a buy button.
 * From the app the address carries a signed pass (`?pass=`) that says who buys what; the button then starts the
 * payment. Signed in on the website, the person's own token starts it. Card details are only entered on the
 * payment partner's page.
 */
export function PassPlans(props: PassPlansProps) {
  return (
    <AntTheme>
      <Passes {...props} />
    </AntTheme>
  );
}

function Passes({ account }: PassPlansProps) {
  const params = useSearchParams();
  const pass = params.get("pass");
  const fromApp = pass ? choiceFromToken(pass) : null;
  const [catalog, setCatalog] = useState<PackCatalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [months, setMonths] = useState(() => Number(params.get("months")) || 12);
  const [goal, setGoal] = useState<string>(() => params.get("goal") ?? "all");
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [busyKey, setBusyKey] = useState("");
  const [message, setMessage] = useState("");
  const { rates, country } = usePriceEstimate();

  useEffect(() => {
    let live = true;
    fetchPacks().then((c) => {
      if (!live) return;
      if (c) setCatalog(c);
      else setFailed(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const periods = catalog ? [...new Set(catalog.groups.flatMap((g) => g.periods.map((p) => p.months)))].sort((a, b) => a - b) : [];
  const shown = periods.includes(months) ? months : (periods[periods.length - 1] ?? months);

  async function pay(key: string, choice: PassChoice) {
    if (status === "loading") return;
    setBusyKey(key);
    setStatus("loading");
    setMessage("");
    try {
      if (account) {
        window.location.assign(await startPassCheckout(await account.getToken(), choice));
        return;
      }
      if (!pass) return;
      const res = await fetch(`${siteConfig.apiUrl}/v1/billing/pass-checkout`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: pass }),
      });
      const data: { checkoutUrl?: unknown; error?: { message?: string } } | null = await res.json().catch(() => null);
      if (res.ok && isSafeCheckoutUrl(data?.checkoutUrl)) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      setMessage(res.status === 410 ? checkoutErrors.expiredPass : (data?.error?.message ?? checkoutErrors.generic));
    } catch (error) {
      setMessage(error instanceof AccountApiError ? error.message : checkoutErrors.generic);
    }
    setStatus("error");
  }

  if (failed) {
    return (
      <p role="alert" className="text-sm text-muted-foreground">
        We could not load the prices. Please refresh the page in a moment.
      </p>
    );
  }
  if (!catalog) return <div className="min-h-[30rem]" aria-hidden="true" />;

  const canPay = Boolean(account) || Boolean(fromApp);
  const target = goal === "single" || catalog.groups.some((g) => g.key === goal) ? goal : "all";

  // From the app: the person already chose in the app, so show exactly that and one button.
  if (!account && pass) {
    const cents = fromApp ? priceOfChoice(catalog, fromApp) : null;
    if (!fromApp || cents === null) {
      return (
        <p role="alert" className="text-sm text-muted-foreground">
          {checkoutErrors.expiredPass}
        </p>
      );
    }
    const local = localPrice(cents, rates, country);
    const group = fromApp.kind === "pack" ? catalog.groups.find((g) => g.key === fromApp.group) : null;
    const available =
      fromApp.kind === "single" ? catalog.single.available : group?.periods.find((p) => p.months === fromApp.months)?.available;
    return (
      <div className="mx-auto max-w-sm rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <IconTile name={fromApp.kind === "single" ? "navigation" : "route"} />
          <div>
            <h3 className="text-xl font-bold">{fromApp.kind === "single" ? "1 journey" : `${fromApp.journeys} journeys`}</h3>
            <p className="text-sm text-muted-foreground">
              {fromApp.kind === "single" ? "Single journey" : groupNames[fromApp.group] ?? group?.name ?? "Journey pack"}
            </p>
          </div>
        </div>
        <p className="mt-4 font-heading text-4xl font-extrabold tracking-tight">{usd(cents)}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {fromApp.kind === "single"
            ? `Valid for ${validFor(catalog.single.validMonths)}. Pay once.`
            : `Valid for ${validFor(fromApp.months)}. Pay once, no renewal.`}
        </p>
        {local ? <p className="mt-1 text-sm font-semibold">{`About ${local} in ${country?.name}`}</p> : null}
        <div className="mt-6 space-y-2">
          <Button
            type="primary"
            shape="round"
            size="large"
            block
            disabled={!available}
            onClick={() => pay("app", fromApp)}
            loading={status === "loading"}
          >
            {!available
              ? "Currently unavailable"
              : status === "loading"
                ? "Opening secure payment..."
                : `Continue to secure payment · ${usd(cents)}`}
          </Button>
          <p
            role={status === "error" ? "alert" : undefined}
            aria-live="polite"
            className="min-h-6 text-center text-xs text-muted-foreground"
          >
            {status === "error" ? message : "You will pay on a secure page run by Dodo Payments."}
          </p>
        </div>
      </div>
    );
  }

  // The best saving each period offers, so the tab can say what a longer period is worth.
  const saveFor = (m: number) =>
    Math.max(0, ...catalog.groups.flatMap((g) => g.periods.filter((p) => p.months === m).map((p) => p.savePercent)));

  return (
    <div>
      <div className="mb-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Travel goal">
        {[
          ["all", "Compare all"],
          ["single", "Single"],
          ...catalog.groups.map((g) => [
            g.key,
            groupNames[g.key] ?? g.name,
          ]),
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={target === key}
            onClick={() => setGoal(key)}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${target === key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {target !== "single" && (
        <>
          <p className="mb-2 text-center text-sm font-semibold">How long do you need your pass?</p>
          <div className="flex justify-center">
            <Segmented
              block
              className="pricing-tabs w-full max-w-md !border !border-border !shadow-sm"
              aria-label="How long the journeys last"
              value={shown}
              onChange={(v) => setMonths(Number(v))}
              options={periods.map((m) => {
                const save = saveFor(m);
                return {
                  value: m,
                  label: (
                    <span className="flex flex-col items-center gap-0.5 px-0.5 text-[13px] font-semibold leading-tight sm:flex-row sm:gap-1.5 sm:px-1 sm:text-sm">
                      {periodLabel(m)}
                      {save > 0 ? (
                        <span className="rounded-full bg-success px-1.5 py-0.5 text-[0.6rem] font-bold leading-none text-success-foreground sm:text-[0.65rem]">{`Save ${save}%`}</span>
                      ) : null}
                    </span>
                  ),
                };
              })}
            />
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">Pay once for the period you choose. It does not renew.</p>

          <div className={target === "all" ? "mt-5 grid items-stretch gap-4 lg:grid-cols-3" : "mx-auto mt-5 max-w-lg"}>
            {target === "all" && <FreeCard monthlyFree={catalog.freeJourneysPerMonth} />}
            {catalog.groups
              .filter((g) => target === "all" || g.key === target)
              .map((group) => (
                <GroupCard
                  key={group.key}
                  group={group}
                  months={shown}
                  index={Math.min(
                    sizes[group.key] ?? Math.max(0, group.journeys.indexOf(Number(params.get("count")))),
                    group.journeys.length - 1,
                  )}
                  onIndex={(i) => setSizes((s) => ({ ...s, [group.key]: i }))}
                  canPay={canPay}
                  busy={status === "loading" && busyKey === group.key}
                  error={status === "error" && busyKey === group.key ? message : ""}
                  onPay={(choice) => pay(group.key, choice)}
                />
              ))}
          </div>
        </>
      )}
      {(target === "all" || target === "single") && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <IconTile name="navigation" />
            <div>
              <h3 className="text-base font-bold">Single</h3>
              <p className="text-sm text-muted-foreground">{`Valid for ${validFor(catalog.single.validMonths)}.`}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:justify-end">
            <p className="font-heading text-2xl font-extrabold tracking-tight">{usd(catalog.single.priceCents)}</p>
            {canPay ? (
              <Button
                shape="round"
                onClick={() => pay("single", { kind: "single" })}
                disabled={!catalog.single.available}
                loading={status === "loading" && busyKey === "single"}
              >
                {catalog.single.available ? "Buy 1 journey" : "Currently unavailable"}
              </Button>
            ) : (
              <Button shape="round" disabled={!catalog.single.available} href="/account/plan?goal=single">
                {catalog.single.available ? "Choose one journey" : "Currently unavailable"}
              </Button>
            )}
          </div>
          <p
            role={status === "error" && busyKey === "single" ? "alert" : undefined}
            aria-live="polite"
            className="text-xs text-muted-foreground empty:hidden sm:w-full"
          >
            {status === "error" && busyKey === "single" ? message : ""}
          </p>
        </div>
      )}

      <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
        {assurances.map((a) => (
          <li key={a.text} className="flex items-center gap-1.5">
            <Icon name={a.icon} className="size-3.5 shrink-0 text-primary" />
            <span>{a.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const assurances: readonly { icon: IconName; text: string }[] = [
  { icon: "checkCircle", text: "Pay once, no renewal" },
  { icon: "lock", text: "Secure payment by Dodo Payments" },
  { icon: "tag", text: "Prices in US dollars, taxes included" },
];

/** The API calls the groups "Everyday trips" and "Frequent travellers"; here they get shorter names. */
const groupNames: Record<string, string> = { everyday: "Explorer", frequent: "Pro" };

function Check({ children }: { children: string }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Icon name="check" className="size-2.5" />
      </span>
      <span>{children}</span>
    </li>
  );
}

/** What someone gets without paying: the plan that never expires. */
function FreeCard({ monthlyFree }: { monthlyFree: number }) {
  return (
    <section className="flex flex-col rounded-2xl border border-border bg-card p-4 sm:p-5" aria-label="Free">
      <div className="flex items-center gap-3">
        <IconTile name="heart" />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold">Free</h3>
          <p className="text-xs text-muted-foreground">{freePlan.tagline}</p>
        </div>
      </div>
      <div className="mt-4">
        <p className="flex items-baseline gap-2">
          <span className="font-heading text-3xl font-extrabold tracking-tight">{freePlan.price}</span>
          <span className="text-sm font-semibold text-muted-foreground">forever</span>
        </p>
      </div>
      <div className="mt-4 rounded-xl bg-muted px-4 py-3 text-xs text-muted-foreground">
        No card needed. Packs are only for when you need more than the free journeys.
      </div>
      <div className="mt-4 space-y-1.5">
        <Button type="primary" shape="round" size="large" block href="/account">
          Start free
        </Button>
        <p className="min-h-4 text-center text-xs text-muted-foreground">Free for as long as you like</p>
      </div>
      <ul className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
        <Check>{`${monthlyFree} free journeys every month`}</Check>
        {freePlan.features.map((item) => (
          <Check key={item}>{item}</Check>
        ))}
      </ul>
    </section>
  );
}

type GroupCardProps = {
  group: PackGroup;
  months: number;
  index: number;
  onIndex: (index: number) => void;
  canPay: boolean;
  busy: boolean;
  error: string;
  onPay: (choice: PassChoice) => void;
};

function GroupCard({ group, months, index, onIndex, canPay, busy, error, onPay }: GroupCardProps) {
  const { rates, country } = usePriceEstimate();
  const count = group.journeys[index] ?? group.journeys[0] ?? 0;
  const period = group.periods.find((p) => p.months === months);
  const cents = period?.prices.find((p) => p.journeys === count)?.priceCents ?? null;
  const ready = Boolean(period?.available) && cents !== null;
  const local = cents === null ? null : localPrice(cents, rates, country);
  const name = groupNames[group.key] ?? group.name;
  return (
    <section className="flex flex-col rounded-2xl border border-border bg-card p-4 sm:p-5" aria-label={name}>
      <div className="flex items-center gap-3">
        <IconTile name={group.key === "frequent" ? "route" : "pin"} />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold">{name}</h3>
          <p className="text-xs text-muted-foreground">{group.tagline}</p>
        </div>
        {period && period.savePercent > 0 ? (
          <span className="shrink-0 rounded-full bg-success px-2 py-0.5 text-[0.7rem] font-bold text-success-foreground">{`Save ${period.savePercent}%`}</span>
        ) : null}
      </div>

      {cents !== null && period ? (
        <div className="mt-4">
          <p className="flex items-baseline gap-2">
            <span className="font-heading text-3xl font-extrabold tracking-tight">{usd(cents)}</span>
            <span className="text-sm font-semibold text-muted-foreground">{`for ${count} journeys`}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold text-foreground">{`${usd(period.unitCents)} per journey`}</span>{" "}
            {`· valid for ${validFor(months)}`}
          </p>
          {local ? <p className="mt-1 text-xs font-semibold">{`About ${local} in ${country?.name}`}</p> : null}
        </div>
      ) : null}

      <div className="mt-4">
        <JourneyDial label={`Number of journeys, ${name}`} options={group.journeys} index={index} onChange={onIndex} />
      </div>

      <div className="mt-4 space-y-1.5">
        {canPay ? (
          <Button
            type="primary"
            shape="round"
            size="large"
            block
            disabled={!ready}
            loading={busy}
            onClick={() => onPay({ kind: "pack", group: group.key, months, journeys: count })}
          >
            {!ready ? "Currently unavailable" : busy ? "Opening secure payment..." : `Buy ${count} journeys`}
          </Button>
        ) : (
          <Button
            type="primary"
            shape="round"
            size="large"
            block
            disabled={!ready}
            href={`/account/plan?goal=${encodeURIComponent(group.key)}&months=${months}&count=${count}`}
          >
            {ready ? `Choose ${count} journeys` : "Currently unavailable"}
          </Button>
        )}
        <p role={error ? "alert" : undefined} aria-live="polite" className="min-h-4 text-center text-xs text-muted-foreground">
          {error || "Pay once, no renewal"}
        </p>
      </div>
      <ul className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
        {passFeatures(months).map((item) => (
          <Check key={item}>{item}</Check>
        ))}
      </ul>
    </section>
  );
}
