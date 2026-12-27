"use client";

import { Button, Segmented } from "antd";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AccountApiError, startCheckout, startPassCheckout } from "@/components/account/accountApi";
import { AntTheme } from "@/components/pricing/AntTheme";
import { JourneyDial } from "@/components/pricing/JourneyDial";
import { usePriceEstimate } from "@/components/pricing/PriceEstimateProvider";
import { useShopToken } from "@/components/pricing/useShopToken";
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
  shopEmail,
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
 * The app shows no prices: it opens this page with `#shop=`, a signed link that says who is buying, and the person
 * chooses here. An older app sends `?pass=`, which also says what was chosen. Signed in on the website, the person's own token starts it. Card details are only entered on the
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
  const ticket = !account && params.get("plan") === "familyYearly" ? params.get("t") : null;
  const appLink = useShopToken();
  const shop = account ? null : appLink;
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

  // Someone who came from the app wants the passes, not the top of the page.
  const arrived = Boolean(shop) && Boolean(catalog);
  useEffect(() => {
    if (arrived) document.getElementById("plans")?.scrollIntoView();
  }, [arrived]);

  const periods = catalog ? [...new Set(catalog.groups.flatMap((g) => g.periods.map((p) => p.months)))].sort((a, b) => a - b) : [];
  const shown = periods.includes(months) ? months : (periods[periods.length - 1] ?? months);

  async function pay(key: string, choice: PassChoice | "family") {
    if (status === "loading") return;
    setBusyKey(key);
    setStatus("loading");
    setMessage("");
    try {
      if (account) {
        const token = await account.getToken();
        window.location.assign(choice === "family" ? await startCheckout(token, "familyYearly") : await startPassCheckout(token, choice));
        return;
      }
      const family = choice === "family";
      const [path, body] = shop
        ? ["shop-checkout", { token: shop, ...(family ? { kind: "family" } : choice) }]
        : family
          ? ["checkout", { ticket, plan: "familyYearly", coupon: params.get("coupon") ?? undefined }]
          : ["pass-checkout", { token: pass }];
      const res = await fetch(`${siteConfig.apiUrl}/v1/billing/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: { checkoutUrl?: unknown; error?: { message?: string } } | null = await res.json().catch(() => null);
      if (res.ok && isSafeCheckoutUrl(data?.checkoutUrl)) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      setMessage(res.status === 410 ? (shop ? checkoutErrors.expiredShop : family ? checkoutErrors.expired : checkoutErrors.expiredPass) : (data?.error?.message ?? checkoutErrors.generic));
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

  const canPay = Boolean(account) || Boolean(fromApp) || Boolean(shop);
  const target = ticket ? "family" : goal === "family" || goal === "single" || catalog.groups.some((g) => g.key === goal) ? goal : "all";

  // From the app: the person already chose in the app, so show exactly that and one button.
  if (!account && !shop && pass) {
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
      fromApp.kind === "single" ? catalog.single.available : group?.periods.find((p) => p.months === fromApp.months)?.prices.find((p) => p.journeys === fromApp.journeys)?.available;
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

  const { family } = catalog;
  const buyer = shop ? shopEmail(shop) : null;
  return (
    <div>
      {buyer ? (
        <p className="mb-5 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
          <Icon name="checkCircle" className="size-4 shrink-0 text-success" />
          <span className="min-w-0 break-words">
            Your pass will be added to <strong className="text-foreground">{buyer}</strong>
          </span>
        </p>
      ) : null}
      {!ticket && <div className="mb-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Travel goal">
        {[
          ["all", "Compare all"],
          ["single", "Single"],
          ...catalog.groups.map((g) => [
            g.key,
            groupNames[g.key] ?? g.name,
          ]),
          ["family", "Family Pack"],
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
      </div>}
      {target !== "family" && target !== "single" && (
        <>
          <p className="mb-2 text-center text-sm font-semibold">How long do you need your pass?</p>
          <div className="flex justify-center">
            <Segmented
              block
              className="pricing-tabs w-full max-w-md !border !border-border !shadow-sm"
              aria-label="How long the journeys last"
              value={shown}
              onChange={(v) => setMonths(Number(v))}
              options={periods.map((m) => ({ value: m, label: periodLabel(m) }))}
            />
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">Pay once for the period you choose. It does not renew.</p>

          <div className={target === "all" ? `mt-5 grid items-stretch gap-4 ${shop ? "lg:grid-cols-2" : "lg:grid-cols-3"}` : "mx-auto mt-5 max-w-lg"}>
            {target === "all" && !shop && <FreeCard freeLimit={catalog.freeLimit} />}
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

      {(target === "all" || target === "family") && (
        <section className="mx-auto mt-5 flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-primary/20 bg-primary/5 p-6">
          <div>
            <h3 className="font-heading text-xl font-bold">Family Pack</h3>
            <p className="mt-1 text-sm">Unlimited journeys for you and {family.members} people you invite by email. Includes Pro tools and Family map.</p>
            <p className="mt-2 text-xs text-muted-foreground">Valid for {validFor(family.months)}. Renews annually until cancelled.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <strong className="font-heading text-2xl">{usd(family.priceCents)} / year</strong>
            <Button type="primary" shape="round" disabled={!family.available || status === "loading"}
              href={account || ticket || shop ? undefined : "/account/plan?goal=family"}
              onClick={account || ticket || shop ? () => pay("family", "family") : undefined}>
              {family.available ? "Get Family Pack" : "Currently unavailable"}
            </Button>
          </div>
          {busyKey === "family" && status === "error" && <p role="alert">{message}</p>}
        </section>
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
  { icon: "checkCircle", text: "One-time journey passes" },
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
function FreeCard({ freeLimit }: { freeLimit: number }) {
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
          <span className="text-sm font-semibold text-muted-foreground">to start</span>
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
        <Check>{`${freeLimit} free journeys per account`}</Check>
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
  const price = period?.prices.find((p) => p.journeys === count);
  const cents = price?.priceCents ?? null;
  const ready = Boolean(price?.available) && cents !== null;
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
        {price && price.savePercent > 0 ? (
          <span className="shrink-0 rounded-full bg-success px-2 py-0.5 text-[0.7rem] font-bold text-success-foreground">{`Save ${price.savePercent}%`}</span>
        ) : null}
      </div>

      {cents !== null && period ? (
        <div className="mt-4">
          <p className="flex items-baseline gap-2">
            <span className="font-heading text-3xl font-extrabold tracking-tight">{usd(cents)}</span>
            <span className="text-sm font-semibold text-muted-foreground">{`for ${count} journeys`}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold text-foreground">One-time payment</span>{" "}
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
          {error || "One-time journey passes"}
        </p>
      </div>
      <ul className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
        <Check>Plate scanner and trip reminders</Check>
        {group.key === "frequent" && <Check>Monthly Travel Wrapped insights</Check>}
        {passFeatures(months).map((item) => (
          <Check key={item}>{item}</Check>
        ))}
      </ul>
    </section>
  );
}
