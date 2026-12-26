import type { Metadata } from "next";
import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { Section } from "@/components/ui/Section";
import { CheckoutResult } from "@/components/sections/CheckoutResult";
import { PageHero } from "@/components/sections/PageHero";

export const metadata: Metadata = buildMetadata({
  title: "Check your journey balance",
  description:
    "Check your journey balance in your Arrivo account after payment.",
  path: "/pricing/success",
});

export default function PaymentReceivedPage() {
  return (
    <>
      <PageHero eyebrow="Journey passes" title="Back to your journey" intro="Your payment page has closed. Here is what happens next." />
      <Section id="result" title="What happens now">
        <Suspense fallback={<div className="min-h-48" aria-hidden="true" />}>
          <CheckoutResult />
        </Suspense>
      </Section>
    </>
  );
}
