"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AccountApiError, startPassCheckout } from "@/components/account/accountApi";
import { usePriceEstimate } from "@/components/pricing/PriceEstimateProvider";
import { Button } from "@/components/ui/Button";
import { CheckList } from "@/components/ui/CheckList";
import { checkoutErrors, localPrice, usd } from "@/config/pricing";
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
export function PassPlans({ account }: PassPlansProps) {
  const params = useSearchParams();
  const pass = params.get("pass");
  const fromApp = pass ? choiceFromToken(pass) : null;
  const [catalog, setCatalog] = useState<PackCatalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [months, setMonths] = useState(12);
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
  const bestSave = catalog ? Math.max(0, ...catalog.groups.flatMap((g) => g.periods.map((p) => p.savePercent))) : 0;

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
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6">
        <h3 className="text-xl font-bold">{fromApp.kind === "single" ? "1 journey" : `${fromApp.journeys} journeys`}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {fromApp.kind === "single"
            ? `Valid for ${validFor(catalog.single.validMonths)}. Pay once.`
            : `${group?.name ?? "Journey pack"}. Valid for ${validFor(fromApp.months)}. Pay once, no renewal.`}
        </p>
        <p className="mt-4 text-3xl font-extrabold">{usd(cents)}</p>
        {local ? <p className="text-xs text-muted-foreground">{`About ${local} in ${country?.name}`}</p> : null}
        <div className="mt-5 space-y-2">
          <Button onClick={() => pay("app", fromApp)} disabled={status === "loading"} size="sm" className="w-full">
            {status === "loading" ? "Opening secure payment..." : `Continue to secure payment · ${usd(cents)}`}
          </Button>
          <p role={status === "error" ? "alert" : undefined} aria-live="polite" className="min-h-6 text-xs text-muted-foreground">
            {status === "error" ? message : "You will pay on a secure page run by Dodo Payments."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">{`Every month you get ${catalog.freeJourneysPerMonth} free journeys. Packs are for when you need more.`}</p>
      <div role="radiogroup" aria-label="How long the journeys last" className="mx-auto grid max-w-md grid-cols-3 gap-1 rounded-full bg-secondary p-1">
        {periods.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={m === shown}
            onClick={() => setMonths(m)}
            className={`min-h-10 rounded-full px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight ${m === shown ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-card"}`}
          >
            {periodLabel(m)}
          </button>
        ))}
      </div>
      {bestSave > 0 ? <p className="mt-2 text-center text-xs font-semibold">{`Save up to ${bestSave}% with ${periodLabel(periods[periods.length - 1] ?? shown)}`}</p> : null}

      <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-2">
        {catalog.groups.map((group) => (
          <GroupCard
            key={group.key}
            group={group}
            months={shown}
            index={Math.min(sizes[group.key] ?? 0, group.journeys.length - 1)}
            onIndex={(i) => setSizes((s) => ({ ...s, [group.key]: i }))}
            canPay={canPay}
            busy={status === "loading" && busyKey === group.key}
            error={status === "error" && busyKey === group.key ? message : ""}
            onPay={(choice) => pay(group.key, choice)}
          />
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6">
        <h3 className="text-lg font-bold">Just one journey?</h3>
        <p className="mt-1 text-sm text-muted-foreground">{`Buy a single journey whenever you need one. Valid for ${validFor(catalog.single.validMonths)}.`}</p>
        <p className="mt-3 text-2xl font-extrabold">{usd(catalog.single.priceCents)}</p>
        <div className="mt-4 max-w-xs">
          {canPay ? (
            <Button onClick={() => pay("single", { kind: "single" })} disabled={!catalog.single.available || status === "loading"} variant="outline" size="sm" className="w-full">
              {!catalog.single.available ? "Not open yet" : status === "loading" && busyKey === "single" ? "Opening secure payment..." : "Buy 1 journey"}
            </Button>
          ) : (
            <Button href="/account/plan" variant="outline" size="sm" className="w-full">
              Sign in to buy
            </Button>
          )}
          <p role={status === "error" && busyKey === "single" ? "alert" : undefined} aria-live="polite" className="mt-2 min-h-5 text-xs text-muted-foreground">
            {status === "error" && busyKey === "single" ? message : ""}
          </p>
        </div>
      </div>
    </div>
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
  const sliderId = `slider-${group.key}`;
  return (
    <section className="flex flex-col rounded-2xl border border-border bg-card p-6" aria-label={group.name}>
      <h3 className="text-xl font-bold">{group.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{group.tagline}</p>
      {cents !== null && period ? (
        <div className="mt-5">
          <p className="text-3xl font-extrabold">
            {usd(cents)} <span className="text-base font-medium text-muted-foreground">{`for ${count} journeys`}</span>
          </p>
          <p className="text-xs text-muted-foreground">{`Valid for ${validFor(months)} · About ${usd(period.unitCents)} per journey`}</p>
          {local ? <p className="text-xs text-muted-foreground">{`About ${local} in ${country?.name}`}</p> : null}
        </div>
      ) : null}
      <label htmlFor={sliderId} className="mt-5 block text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
        Number of journeys
      </label>
      <input
        id={sliderId}
        type="range"
        min={0}
        max={group.journeys.length - 1}
        step={1}
        value={index}
        onChange={(e) => onIndex(Number(e.target.value))}
        aria-valuetext={`${count} journeys`}
        className="mt-2 w-full accent-[var(--color-primary)]"
      />
      <div className="mt-1 flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        {group.journeys.map((n, i) => (
          <span key={n} className={i === index ? "font-extrabold text-foreground" : ""}>
            {n}
          </span>
        ))}
      </div>
      <div className="mt-5 space-y-2">
        {canPay ? (
          <Button onClick={() => onPay({ kind: "pack", group: group.key, months, journeys: count })} disabled={!ready || busy} size="sm" className="w-full">
            {!ready ? "Not open yet" : busy ? "Opening secure payment..." : `Buy ${count} journeys`}
          </Button>
        ) : (
          <Button href="/account/plan" size="sm" className="w-full">
            Sign in to buy
          </Button>
        )}
        <p role={error ? "alert" : undefined} aria-live="polite" className="min-h-5 text-center text-xs text-muted-foreground">
          {error || "Pay once, no renewal"}
        </p>
      </div>
      <div className="mt-4 border-t border-border pt-4">
        <p className="mb-3 text-sm font-semibold">Highlights include:</p>
        <CheckList items={passFeatures(months)} size="sm" />
      </div>
    </section>
  );
}
