import { siteConfig } from "@/config/site";

/** What the API says about the journey packs (`GET /v1/billing/packs`). The prices live only there. */
export type PackPeriod = {
  months: number;
  unitCents: number;
  savePercent: number;
  /** False until the payment product for it is set up. */
  available: boolean;
  prices: { journeys: number; priceCents: number }[];
};

export type PackGroup = {
  key: string;
  name: string;
  tagline: string;
  journeys: number[];
  periods: PackPeriod[];
};

export type PackCatalog = {
  groups: PackGroup[];
  single: { priceCents: number; validMonths: number; available: boolean };
  freeJourneysPerMonth: number;
};

/** What someone buys: a pack of journeys, or one journey. */
export type PassChoice = { kind: "single" } | { kind: "pack"; group: string; months: number; journeys: number };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** A reply that does not look right is refused whole, so a half-understood price is never shown. */
export function parsePacks(json: unknown): PackCatalog | null {
  if (!isObject(json) || !Array.isArray(json.groups) || !isObject(json.single)) return null;
  const { single } = json;
  if (!isNum(single.priceCents) || !isNum(single.validMonths)) return null;
  const groups: PackGroup[] = [];
  for (const g of json.groups) {
    if (!isObject(g) || typeof g.key !== "string" || typeof g.name !== "string" || !Array.isArray(g.journeys) || !Array.isArray(g.periods)) return null;
    const periods: PackPeriod[] = [];
    for (const p of g.periods) {
      if (!isObject(p) || !isNum(p.months) || !isNum(p.unitCents) || !isNum(p.savePercent) || !Array.isArray(p.prices)) return null;
      const prices = p.prices.filter((x): x is { journeys: number; priceCents: number } => isObject(x) && isNum(x.journeys) && isNum(x.priceCents));
      periods.push({ months: p.months, unitCents: p.unitCents, savePercent: p.savePercent, available: p.available === true, prices });
    }
    groups.push({
      key: g.key,
      name: g.name,
      tagline: typeof g.tagline === "string" ? g.tagline : "",
      journeys: g.journeys.filter(isNum),
      periods,
    });
  }
  return {
    groups,
    single: { priceCents: single.priceCents, validMonths: single.validMonths, available: single.available === true },
    freeJourneysPerMonth: isNum(json.freeJourneysPerMonth) ? json.freeJourneysPerMonth : 2,
  };
}

export async function fetchPacks(): Promise<PackCatalog | null> {
  try {
    const res = await fetch(`${siteConfig.apiUrl}/v1/billing/packs`);
    return res.ok ? parsePacks(await res.json().catch(() => null)) : null;
  } catch {
    return null;
  }
}

/**
 * What a pass from the app says it is for, read only to show a summary before paying. The server signs the pass
 * and decides what is charged, so nothing here can change the price.
 */
export function choiceFromToken(token: string): PassChoice | null {
  try {
    const body = token.split(".")[0];
    if (!body) return null;
    const padded = body.replace(/-/g, "+").replace(/_/g, "/");
    const json: unknown = JSON.parse(atob(padded));
    if (!isObject(json) || !isObject(json.c)) return null;
    const c = json.c;
    if (c.kind === "single") return { kind: "single" };
    if (c.kind === "pack" && typeof c.group === "string" && isNum(c.months) && isNum(c.journeys)) {
      return { kind: "pack", group: c.group, months: c.months, journeys: c.journeys };
    }
    return null;
  } catch {
    return null;
  }
}

/** The price of a choice in cents, or null when it is not in the catalog. */
export function priceOfChoice(catalog: PackCatalog, choice: PassChoice): number | null {
  if (choice.kind === "single") return catalog.single.priceCents;
  const period = catalog.groups.find((g) => g.key === choice.group)?.periods.find((p) => p.months === choice.months);
  return period?.prices.find((p) => p.journeys === choice.journeys)?.priceCents ?? null;
}

/** How long a pass can be used: "1 month", "6 months", "1 year". */
export const validFor = (months: number): string => (months === 1 ? "1 month" : months === 12 ? "1 year" : `${months} months`);

/** The toggle labels: "Monthly", "6 Months", "Yearly". */
export const periodLabel = (months: number): string => (months === 1 ? "Monthly" : months === 12 ? "Yearly" : `${months} Months`);

/** What every pass includes. */
export const passFeatures = (months: number): string[] => [
  "Up to 10 trusted contacts while your journeys last",
  "Family circle: add your whole family to a journey in one tap",
  "Live location, late alerts and a watch link",
  `Use them any time in the next ${validFor(months)}`,
];
