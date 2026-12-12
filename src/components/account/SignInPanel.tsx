"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Icon, type IconName } from "@/components/ui/Icon";
import { siteConfig } from "@/config/site";
import { useAccount } from "./AccountProvider";

const promises: readonly { icon: IconName; title: string; text: string }[] = [
  { icon: "navigation", title: "Shared only while you travel", text: "Your contacts see you during a journey and nowhere else." },
  { icon: "userCheck", title: "Your people say yes first", text: "Nobody sees anything until they accept your invitation." },
  { icon: "lock", title: "Your card stays private", text: "You pay on a secure page run by Dodo Payments." },
];

/** Google's "G". Its four colours are part of Google's brand rules, so they are not site tokens. */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

const ROUTE = "M 40 200 C 120 200, 120 100, 200 104 S 320 190, 360 110 S 410 50, 430 46";

/** A drawn journey: a route, the traveller moving along it, and the two moments contacts care about. */
function RouteArt() {
  return (
    <div className="relative mt-6 h-52 xl:h-56" aria-hidden="true">
      <svg viewBox="0 0 480 240" className="absolute inset-0 size-full" fill="none">
        <path d={ROUTE} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" className="stroke-primary-foreground/45" />
        <path d="M 40 200 C 120 200, 120 100, 200 104" strokeWidth="4" strokeLinecap="round" className="stroke-primary-foreground" />
        <circle cx="40" cy="200" r="8" className="fill-primary stroke-primary-foreground" strokeWidth="3" />
        <circle cx="430" cy="46" r="8" className="fill-primary-foreground" />
        <circle cx="430" cy="46" r="16" className="stroke-primary-foreground/40" strokeWidth="2" />
        <g className="motion-reduce:hidden">
          <circle r="16" className="animate-ping fill-primary-foreground/30">
            <animateMotion dur="9s" repeatCount="indefinite" path={ROUTE} />
          </circle>
          <circle r="9" className="fill-primary-foreground stroke-highlight" strokeWidth="4">
            <animateMotion dur="9s" repeatCount="indefinite" path={ROUTE} />
          </circle>
        </g>
        <g className="hidden motion-reduce:block">
          <circle cx="200" cy="104" r="9" className="fill-primary-foreground stroke-highlight" strokeWidth="4" />
        </g>
      </svg>

      <div className="absolute left-0 top-0 flex items-center gap-3 rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 p-3 pr-4 shadow-lg backdrop-blur">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-foreground text-primary">
          <Icon name="navigation" className="size-4" />
        </span>
        <span>
          <span className="block text-sm font-bold">Journey in progress</span>
          <span className="flex items-center gap-1.5 text-xs text-primary-foreground/75">
            <span className="size-2 animate-pulse rounded-full bg-success-foreground" />
            Live, shared with your people
          </span>
        </span>
      </div>

      <div className="absolute bottom-0 right-0 flex items-center gap-3 rounded-2xl border border-primary-foreground/20 bg-primary-foreground p-3 pr-4 text-primary shadow-lg">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-success text-success-foreground">
          <Icon name="check" className="size-4" />
        </span>
        <span>
          <span className="block text-sm font-bold">Arrived safely</span>
          <span className="block text-xs text-muted-foreground">Your contacts were told</span>
        </span>
      </div>
    </div>
  );
}

/** The dark side of the screen: what Arrivo is for, a drawn journey, and what we promise. */
function BrandSide() {
  return (
    <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:gap-8 xl:p-12">
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-highlight/50 via-primary to-primary" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(var(--primary-foreground)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 size-[26rem] rounded-full bg-highlight/30 blur-3xl" />

      <Link href="/" className="relative inline-flex w-fit items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground">
        <BrandMark className="size-10 !bg-primary-foreground !text-primary" />
        <span className="text-xl font-extrabold tracking-tight">{siteConfig.name}</span>
      </Link>

      <div className="relative">
        <Heading level={2} className="max-w-md text-4xl font-bold leading-tight tracking-tight text-primary-foreground">
          Every journey, safely home.
        </Heading>
        <p className="mt-3 max-w-md text-lg text-primary-foreground/80">Share your trip with the people who matter, and manage your plan in one calm place.</p>
        <RouteArt />
      </div>

      <ul className="relative grid gap-3 xl:grid-cols-3 xl:gap-4">
        {promises.map((p) => (
          <li key={p.title} className="rounded-2xl border border-primary-foreground/15 bg-primary-foreground/5 p-3.5">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-foreground/15">
              <Icon name={p.icon} className="size-4" />
            </span>
            <span className="mt-2.5 block text-sm font-bold">{p.title}</span>
            <span className="mt-1 block text-xs leading-relaxed text-primary-foreground/75">{p.text}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[1.05fr_1fr]">
      <BrandSide />
      <div className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-highlight lg:hidden">
            <BrandMark className="size-9" />
            <span className="text-lg font-extrabold tracking-tight">{siteConfig.name}</span>
          </Link>
          {children}
        </div>
        <nav aria-label="Website" className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-foreground underline">
            Back to the website
          </Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center underline">
            Terms of Service
          </Link>
          <Link href="/privacy-policy" className="inline-flex min-h-11 items-center underline">
            Privacy Policy
          </Link>
        </nav>
      </div>
    </div>
  );
}

/** What shows instead of the dashboard until someone is signed in: the sign-in button, or a note that it is not set up yet. */
export function SignInPanel() {
  const { auth, signIn } = useAccount();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function start() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await signIn();
    } catch {
      setMessage("We could not start the sign-in. Please try again in a moment.");
      setBusy(false);
    }
  }

  if (auth.status === "unconfigured") {
    return (
      <Screen>
        <Heading level={1} size={2}>
          Your Arrivo account
        </Heading>
        <p className="mt-3 text-muted-foreground">
          Signing in on the website is not switched on yet. For now you can see and manage your plan in the Arrivo app, under Profile, then Subscription.
        </p>
        <div className="mt-6">
          <Button href={siteConfig.downloadHref} variant="outline">
            Get the Arrivo app
          </Button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <Heading level={1} size={2}>
        Welcome back
      </Heading>
      <p className="mt-2 text-muted-foreground">Sign in with the same Google account you use in the Arrivo app to see your plan and your journeys.</p>

      <button
        type="button"
        onClick={start}
        disabled={busy}
        aria-busy={busy}
        className="mt-8 flex min-h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-border bg-card px-6 text-base font-bold text-foreground shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-highlight active:translate-y-0 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0"
      >
        {busy ? <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-border border-t-primary" /> : <GoogleG />}
        {busy ? "Opening Google..." : "Continue with Google"}
      </button>

      <p role={message ? "alert" : undefined} aria-live="polite" className="mt-3 min-h-5 text-center text-sm text-danger empty:hidden">
        {message}
      </p>

      <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        Secure sign-in
        <span className="h-px flex-1 bg-border" />
      </div>

      <p className="flex items-start gap-3 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
        <Icon name="shieldCheck" className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>We only read your name and email. You pay on a secure page run by Dodo Payments; Arrivo never sees your card.</span>
      </p>
    </Screen>
  );
}
