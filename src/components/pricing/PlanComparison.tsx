"use client";

import { useEffect, useState } from "react";
import { useShopToken } from "@/components/pricing/useShopToken";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { comparePlans, compareRows, usd, type ComparePlan } from "@/config/pricing";
import { fetchPacks, periodLabel, type PackCatalog } from "@/lib/passes";

const PERIODS = [1, 6, 12] as const;

/** "$9" for whole dollars, "$9.50" otherwise. */
const shortUsd = (cents: number): string => usd(cents).replace(/\.00$/, "");

type Offer = { price: string | null; from: boolean; note: string; available: boolean };

/** What a plan costs for the chosen period. The price is null until the API has answered. */
function offerOf(plan: ComparePlan, months: number, catalog: PackCatalog | null): Offer {
  if (plan.key === "free") return { price: "$0", from: false, note: "No card needed", available: true };
  if (plan.key === "family") {
    return { price: catalog && shortUsd(catalog.family.priceCents), from: false, note: "Per year, renews", available: catalog?.family.available ?? true };
  }
  const prices = catalog?.groups.find((g) => g.key === plan.key)?.periods.find((p) => p.months === months)?.prices ?? [];
  const lowest = prices.length ? Math.min(...prices.map((p) => p.priceCents)) : null;
  return {
    price: lowest === null ? null : shortUsd(lowest),
    from: true,
    note: `Pay once, ${periodLabel(months)}`,
    available: prices.length === 0 || prices.some((p) => p.available),
  };
}

function hrefOf(plan: ComparePlan, months: number, fromApp: boolean): string {
  // Someone from the app buys in the cards above, with no sign-in.
  if (fromApp) return "#plans";
  if (plan.key === "free") return "/account";
  return plan.key === "family" ? "/account/plan?goal=family" : `/account/plan?goal=${plan.key}&months=${months}`;
}

const columns = "grid grid-cols-4 md:grid-cols-[minmax(0,1.65fr)_repeat(4,minmax(0,1fr))]";
const featureRows = compareRows.filter((row) => row.values.every((value) => typeof value === "boolean"));

function Inclusion({ included }: { included: boolean }) {
  return (
    <span className={`inline-grid size-6 place-items-center rounded-full ${included ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
      <Icon name={included ? "check" : "close"} className="size-4 [&>path]:stroke-[2.6]" />
      <span className="sr-only">{included ? "Included" : "Not included"}</span>
    </span>
  );
}

/** Every plan next to the others, feature by feature. Prices come from the API, like the cards above. */
export function PlanComparison() {
  const [catalog, setCatalog] = useState<PackCatalog | null>(null);
  const [months, setMonths] = useState<number>(12);
  const fromApp = Boolean(useShopToken());

  useEffect(() => {
    let live = true;
    fetchPacks().then((c) => {
      if (live) setCatalog(c);
    });
    return () => {
      live = false;
    };
  }, []);

  const saving = Math.max(
    0,
    ...(catalog?.groups ?? []).flatMap((g) => g.periods.filter((p) => p.months === 12).flatMap((p) => p.prices.map((x) => x.savePercent))),
  );

  return (
    <div className="overflow-clip rounded-[22px] border border-border bg-card shadow-soft sm:rounded-[28px]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-3 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h3 className="font-heading text-base font-bold text-primary sm:text-lg">Pack validity</h3>
          {saving > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success sm:text-sm">
              <Icon name="tag" className="size-4" />
              Save up to {saving}% with a 1-year pass
            </span>
          )}
        </div>
        <div role="group" aria-label="How long the pass lasts" className="grid w-full grid-cols-3 rounded-full bg-muted p-1 sm:w-auto">
          {PERIODS.map((m) => (
            <button key={m} type="button" aria-pressed={months === m} onClick={() => setMonths(m)}
              className={`min-h-10 cursor-pointer rounded-full px-1 text-xs font-semibold transition-colors sm:px-5 sm:text-sm ${months === m ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-card"}`}>
              {periodLabel(m)}
            </button>
          ))}
        </div>
      </div>

      <div role="table" aria-label="What each plan includes">
        <div role="row" className={`${columns} sticky top-0 z-10 border-b border-border bg-card`}>
          <div role="columnheader" className="sr-only md:not-sr-only md:flex md:items-center md:px-5 md:font-bold md:text-primary">
            Features and limits
          </div>
          {comparePlans.map((plan) => (
            <div key={plan.key} role="columnheader"
              className={`flex min-h-12 items-center justify-center gap-2 border-l border-border/70 px-1 py-2 text-center text-xs font-bold first-of-type:border-l-0 sm:text-base lg:text-lg ${plan.highlight ? "bg-primary text-primary-foreground" : "text-primary"}`}>
              <Icon name={plan.icon} className="hidden size-5 lg:block" />
              {plan.name}
            </div>
          ))}
        </div>
        <div role="row" className={columns}>
          <div role="rowheader" className="sr-only md:not-sr-only md:flex md:flex-col md:justify-center md:gap-2 md:px-5">
            <span className="font-semibold">Price in USD</span>
            <span className="text-sm text-muted-foreground">Taxes included</span>
            <div aria-hidden="true" className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><Inclusion included /> Included</span>
              <span className="flex items-center gap-1.5"><Inclusion included={false} /> Not included</span>
            </div>
          </div>
          {comparePlans.map((plan, c) => {
            const offer = offerOf(plan, months, catalog);
            const count = featureRows.filter((row) => row.values[c] === true).length;
            return (
              <div key={plan.key} role="cell"
                className={`flex min-w-0 flex-col items-center gap-1 border-l border-border/70 px-1 py-4 text-center sm:px-2 lg:py-5 ${plan.highlight ? "bg-primary/[0.07]" : ""}`}>
                <span className="flex flex-col items-center lg:flex-row lg:items-baseline lg:gap-1">
                  <span className="min-h-4 text-xs text-muted-foreground">{offer.from && offer.price ? "From" : ""}</span>
                  <strong className="text-xl tracking-tight sm:text-2xl lg:text-3xl">{offer.price ?? "—"}</strong>
                </span>
                <span className="text-[11px] leading-4 text-muted-foreground sm:text-xs">{offer.note}</span>
                <span className="mt-auto pt-2 text-xs font-semibold text-primary sm:text-sm">
                  {count}/{featureRows.length} <span className="block sm:inline">features</span>
                </span>
                <div className="mt-2 hidden w-full max-w-44 lg:block">
                  <Button size="sm" variant={plan.highlight ? "primary" : "outline"} className="w-full !px-1"
                    disabled={!offer.available} href={offer.available ? hrefOf(plan, months, fromApp) : undefined}>
                    {offer.available ? plan.action : "Unavailable"}
                  </Button>
                </div>
                <div className="mt-1 lg:hidden">
                  {offer.available ? (
                    <a href={hrefOf(plan, months, fromApp)} aria-label={plan.action} className="inline-flex min-h-9 items-center text-xs font-semibold text-primary underline underline-offset-4">
                      {plan.key === "free" ? "Start" : "Choose"}
                    </a>
                  ) : <span className="text-[10px] text-muted-foreground [overflow-wrap:anywhere]">Unavailable</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div role="rowgroup">
          {compareRows.map((row, i) => (
            <div key={row.label} role="row" className={`${columns} border-t border-border/70 transition-colors hover:bg-primary/[0.035]`}>
              <div role="rowheader" className="col-span-4 flex items-center gap-2 px-3 pt-3 text-[13px] font-medium md:col-span-1 md:px-4 md:py-3 md:text-sm lg:gap-3 lg:px-5">
                <span aria-hidden="true" className="inline-flex min-w-6 justify-center rounded-md bg-primary/[0.07] px-1 py-1 text-[11px] font-bold tabular-nums leading-4 text-primary">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {row.label}
              </div>
              {comparePlans.map((plan, c) => {
                const value = row.values[c];
                return (
                  <div key={plan.key} role="cell"
                    className={`flex min-h-11 items-center justify-center px-1 py-2 text-center text-xs font-semibold md:min-h-12 md:border-l md:border-border/70 md:text-sm ${plan.highlight ? "text-primary md:bg-primary/[0.045]" : ""}`}>
                    {typeof value === "string" ? value : <Inclusion included={value} />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
