import type { IconName } from "@/components/ui/Icon";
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
  title: "Choose your journey plan",
  intro: "Your first 2 journeys are free. Then buy a single journey, choose a pack or share an annual Family Pack.",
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
  name: "Family Pack",
  tagline: "Arrivo Plus for you and 2 people you choose, for a year.",
  priceCents: 14900,
  members: 2,
  features: [
    "Everything in Arrivo Plus, for you",
    "Arrivo Plus for 2 more people you invite by email",
    "Each member uses their own Arrivo account",
    "Paid once a year",
  ],
} as const;

export type ComparePlan = {
  /** For the packs, the group's key in the API. */
  key: "free" | "everyday" | "frequent" | "family";
  name: string;
  icon: IconName;
  action: string;
  highlight?: boolean;
};

/** The columns of the comparison table on /pricing. */
export const comparePlans: readonly ComparePlan[] = [
  { key: "free", name: "Free", icon: "heart", action: "Start free" },
  { key: "everyday", name: "Explorer", icon: "pin", action: "Choose Explorer" },
  { key: "frequent", name: "Pro", icon: "route", action: "Choose Pro", highlight: true },
  { key: "family", name: "Family Pack", icon: "users", action: "Get Family Pack" },
];

/** Its rows: words, or whether the plan has it, in the order of `comparePlans`. */
export const compareRows: readonly { label: string; values: readonly [string | boolean, string | boolean, string | boolean, string | boolean] }[] = [
  { label: "Journeys", values: ["2 in total", "5, 10 or 20", "50, 100 or 200", "Unlimited"] },
  { label: "Accounts", values: ["1", "1", "1", "3"] },
  { label: "Trusted contacts", values: ["1", "Up to 10", "Up to 10", "Up to 10"] },
  { label: "Live location sharing", values: [true, true, true, true] },
  { label: "SOS and voice check-ins", values: [true, true, true, true] },
  { label: "Route, stop and night checks", values: [true, true, true, true] },
  { label: "Arrival and running-late alerts", values: [true, true, true, true] },
  { label: "Safety timer and watch link", values: [true, true, true, true] },
  { label: "Journey history and battery report", values: [true, true, true, true] },
  { label: "Family circle, added in one tap", values: [false, true, true, true] },
  { label: "Plate scanner and trip reminders", values: [false, true, true, true] },
  { label: "Monthly Travel Wrapped", values: [false, false, true, true] },
  { label: "Family map and check-in requests", values: [false, false, false, true] },
];

export const payHow = [
  { title: "Choose a goal", text: "Pick a single trip or a pack. Choose how many journeys you want and how long you need them." },
  { title: "Review your total", text: "Check the number of journeys, the expiry period and the price in US dollars." },
  { title: "Pay securely", text: "Complete checkout on the Dodo Payments website." },
  { title: "Check your balance", text: "Open Journey passes on your dashboard or in the Arrivo app under Profile." },
] as const;

export const pricingFaqs: readonly Faq[] = [
  {group:"Account",question:"Who can see me on the Family map?",answer:"Members can see a trip only if they are accepted contacts you selected for it. Sharing ends when your trip ends. The Family Pack renews at $149 each year until cancelled."},
  {group:"Account",question:"Does a pass renew automatically?",answer:"No. You pay once. Use your journeys within the validity period you chose, then buy more only when you need them."},
  {group:"Account",question:"Which journeys do I use first?",answer:"Your two free journeys are used first. After that, Arrivo uses the pass that expires soonest."},
  {group:"Account",question:"What if I already have an unlimited subscription?",answer:"Your existing subscription continues. You can manage it from your account and do not need to buy a pass while it is active."},
  {group:"Account",question:"Which currency am I charged in?",answer:"Prices include taxes and are charged in US dollars. Local prices are estimates based on exchange rates."},
];

export const checkoutErrors = {
  expired: "This link has expired. Open Arrivo and tap Upgrade again.",
  expiredPass: "This link has expired. Open Arrivo, go to Profile, Journey passes and choose your journeys again.",
  expiredShop: "This link has expired. Go back to Arrivo and tap Continue to website again.",
  generic: "We could not start the payment. Please try again in a moment.",
} as const;
