import type { Faq } from "./content";

export type BillingPlanKey = "monthly" | "sixMonths" | "yearly";

/** Every key the checkout accepts: the three ways of paying for Plus, and Arrivo Plus Family. */
export type CheckoutPlanKey = BillingPlanKey | "familyYearly";

export type Interval = {
  key: BillingPlanKey;
  label: string;
  months: number;
  /** US cents, tax included. */
  priceCents: number;
};

/**
 * What Arrivo Plus costs. These three numbers must equal the price of the matching product in the
 * Dodo Payments dashboard (in USD) and `PRICES_USD_CENTS` in the API (`backend/src/domain/plans.ts`): the
 * amount charged is the Dodo product's price, this is only what we show.
 */
export const intervals: readonly Interval[] = [
  { key: "monthly", label: "Monthly", months: 1, priceCents: 299 },
  { key: "sixMonths", label: "6 months", months: 6, priceCents: 1499 },
  { key: "yearly", label: "Yearly", months: 12, priceCents: 2499 },
];

const monthly = intervals[0]!;

/** "$24.99" from 2499 cents. */
export const usd = (cents: number): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

/** What one month costs on this plan, in cents. */
export const perMonthCents = (interval: Interval): number => Math.round(interval.priceCents / interval.months);

/** What paying this way saves, compared with paying monthly for the same time. */
export function saving(interval: Interval): { cents: number; percent: number } {
  const full = monthly.priceCents * interval.months;
  const saved = Math.max(0, full - interval.priceCents);
  return { cents: saved, percent: Math.round((saved / full) * 100) };
}

/** A country people can look prices up for, as the API lists it. */
export type PriceCountry = { code: string; name: string; currency: string };

export type PriceRates = { live: boolean; rates: Record<string, number>; countries: PriceCountry[] };

/**
 * An estimate in the country's money, such as "₹2,099", or null for dollars or an unknown currency.
 * It is only the day's exchange rate: people are charged in US dollars.
 */
export function localPrice(cents: number, rates: PriceRates | null, country: PriceCountry | undefined): string | null {
  if (!rates || !country || country.currency === "USD") return null;
  const rate = rates.rates[country.currency];
  if (!rate) return null;
  const value = (cents / 100) * rate;
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: country.currency,
      maximumFractionDigits: value >= 100 ? 0 : undefined,
    }).format(value);
  } catch {
    return null;
  }
}

export const pricingHead = {
  eyebrow: "Pricing",
  title: "Pay once for the journeys you need",
  intro: "Arrivo is free for a few journeys every month. When you need more, buy a pack or a single journey. One payment, no renewal.",
} as const;

export const freePlan = {
  name: "Arrivo Free",
  tagline: "Everything you need to start.",
  price: "$0",
  features: [
    "Live location sharing during a journey",
    "1 trusted contact",
    "Arrival and running-late alerts",
    "Safety timer and watch link",
    "Journey history and battery report",
  ],
} as const;

export const plusPlan = {
  name: "Arrivo Plus",
  tagline: "For families and anyone who travels a lot.",
  features: [
    "Everything in Arrivo Free",
    "Up to 10 trusted contacts",
    "Family circle: add your whole family to a journey in one tap",
  ],
} as const;

/**
 * Arrivo Plus Family: the owner pays once a year and shares Plus with 2 people invited by email. The price
 * must equal the Dodo product's price and `PRICES_USD_CENTS.familyYearly` in the API (`backend/src/domain/plans.ts`).
 */
export const familyPlan = {
  key: "familyYearly",
  name: "Arrivo Plus Family",
  tagline: "Arrivo Plus for you and 2 people you choose, for a year.",
  priceCents: 4900,
  members: 2,
  features: [
    "Everything in Arrivo Plus, for you",
    "Arrivo Plus for 2 more people you invite by email",
    "Each member uses their own Arrivo account",
    "Paid once a year",
  ],
} as const;

export const payHow = [
  { title: "Choose a goal", text: "Pick a single trip or a pack. Choose how many journeys you want and how long you need them." },
  { title: "Review your total", text: "Check the number of journeys, the expiry period and the one-time price in US dollars." },
  { title: "Pay securely", text: "Complete checkout on the Dodo Payments website." },
  { title: "Check your balance", text: "Open Journey passes on your dashboard or in the Arrivo app under Profile." },
] as const;

export const pricingFaqs: readonly Faq[] = [
  {group:"Account",question:"Does a pass renew automatically?",answer:"No. You pay once. Use your journeys within the validity period you chose, then buy more only when you need them."},
  {group:"Account",question:"Which journeys do I use first?",answer:"Your monthly free journeys are used first. After that, Arrivo uses the pass that expires soonest. Unused free journeys do not roll over."},
  {group:"Account",question:"What if I already have an unlimited subscription?",answer:"Your existing subscription continues. You can manage it from your account and do not need to buy a pass while it is active."},
  {group:"Account",question:"Which currency am I charged in?",answer:"Prices include taxes and are charged in US dollars. Local prices are estimates based on exchange rates."},
];

export const checkoutErrors = {
  expired: "This link has expired. Open Arrivo and tap Upgrade again.",
  expiredPass: "This link has expired. Open Arrivo, go to Profile, Journey passes and choose your journeys again.",
  generic: "We could not start the payment. Please try again in a moment.",
} as const;
