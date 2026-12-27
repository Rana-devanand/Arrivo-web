import { siteConfig } from "@/config/site";

/** What the API says about the journey packs (`GET /v1/billing/packs`). The prices live only there. */
export type PackPeriod = {
  months: number;
  prices: { journeys: number; priceCents: number; savePercent: number; available: boolean }[];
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
  freeLimit: number;
  family: { priceCents: number; months: number; members: number; available: boolean };
};

/** What someone buys: a pack of journeys, or one journey. */
export type PassChoice = { kind: "single" } | { kind: "pack"; group: string; months: number; journeys: number };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** A reply that does not look right is refused whole, so a half-understood price is never shown. */
export function parsePacks(json: unknown): PackCatalog | null {
  if (!isObject(json) || !Array.isArray(json.groups) || !isObject(json.single)) return null;
  const { single, family } = json;
  if (!isObject(family) || !isNum(family.priceCents) || !isNum(family.members) || !isNum(family.months)) return null;
  if (!isNum(single.priceCents) || !isNum(single.validMonths)) return null;
  const groups: PackGroup[] = [];
  for (const g of json.groups) {
    if (!isObject(g) || typeof g.key !== "string" || typeof g.name !== "string" || !Array.isArray(g.journeys) || !Array.isArray(g.periods)) return null;
    const periods: PackPeriod[] = [];
    for (const p of g.periods) {
      if (!isObject(p) || !isNum(p.months) || !Array.isArray(p.prices)) return null;
      const prices: PackPeriod["prices"] = [];
      for (const x of p.prices) {
        if (!isObject(x) || !isNum(x.journeys) || !isNum(x.priceCents) || !isNum(x.savePercent)) return null;
        prices.push({ journeys: x.journeys, priceCents: x.priceCents, savePercent: x.savePercent, available: x.available === true });
      }
      periods.push({ months: p.months, prices });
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
    freeLimit: isNum(json.freeLimit) ? json.freeLimit : 2,
    family: { priceCents: family.priceCents, members: family.members, months: family.months, available: family.available === true },
  };
}

async function loadPacks(): Promise<PackCatalog | null> {
  try {
    const res = await fetch(`${siteConfig.apiUrl}/v1/billing/packs`);
    return res.ok ? parsePacks(await res.json().catch(() => null)) : null;
  } catch {
    return null;
  }
}

let loading: Promise<PackCatalog | null> | null = null;

/** The plan cards and the comparison table ask at the same moment: they share one request. */
export function fetchPacks(): Promise<PackCatalog | null> {
  loading ??= loadPacks().finally(() => {
    loading = null;
  });
  return loading;
}

/** What a signed link from the app says, read only to show it. The server checks the signature when paying. */
function tokenBody(token: string): Record<string, unknown> | null {
  try {
    const body = token.split(".")[0];
    if (!body) return null;
    const json: unknown = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/")));
    return isObject(json) ? json : null;
  } catch {
    return null;
  }
}

const SHOP = "#shop=";

/** The link the app opens (`/pricing#shop=...`): who is buying. It can start a payment and is no sign-in. */
export const shopTokenFrom = (hash: string): string | null => (hash.startsWith(SHOP) && hash.length > SHOP.length ? hash.slice(SHOP.length) : null);

/** The email the app's link is for, so people can see whose journeys they are buying. */
export function shopEmail(token: string): string | null {
  const email = tokenBody(token)?.e;
  return typeof email === "string" ? email : null;
}

/**
 * What a pass from the app says it is for, read only to show a summary before paying. The server signs the pass
 * and decides what is charged, so nothing here can change the price.
 */
export function choiceFromToken(token: string): PassChoice | null {
  const c = tokenBody(token)?.c;
  if (!isObject(c)) return null;
  if (c.kind === "single") return { kind: "single" };
  if (c.kind === "pack" && typeof c.group === "string" && isNum(c.months) && isNum(c.journeys)) {
    return { kind: "pack", group: c.group, months: c.months, journeys: c.journeys };
  }
  return null;
}

/** The price of a choice in cents, or null when it is not in the catalog. */
export function priceOfChoice(catalog: PackCatalog, choice: PassChoice): number | null {
  if (choice.kind === "single") return catalog.single.priceCents;
  const period = catalog.groups.find((g) => g.key === choice.group)?.periods.find((p) => p.months === choice.months);
  return period?.prices.find((p) => p.journeys === choice.journeys)?.priceCents ?? null;
}

/** How long a pass can be used: "1 month", "6 months", "1 year". */
export const validFor = (months: number): string => (months === 1 ? "1 month" : months === 12 ? "1 year" : `${months} months`);

/** Pass validity, independent of payment frequency. */
export const periodLabel = (months: number): string => validFor(months);

/** What every pass includes. */
export const passFeatures = (months: number): string[] => [
  "Up to 10 trusted contacts while your journeys last",
  "Family circle: add your whole family to a journey in one tap",
  "Live location, late alerts and a watch link",
  `Use them any time in the next ${validFor(months)}`,
];
