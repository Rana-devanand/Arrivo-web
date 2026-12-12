import type { Metadata } from "next";
import { Suspense } from "react";
import { payHow, pricingFaqs, pricingHead } from "@/config/pricing";
import { faqJsonLd } from "@/lib/json-ld";
import { buildMetadata } from "@/lib/seo";
import { EstimatePicker } from "@/components/pricing/EstimatePicker";
import { PriceEstimateProvider } from "@/components/pricing/PriceEstimateProvider";
import { FaqList } from "@/components/ui/FaqList";
import { JsonLd } from "@/components/ui/JsonLd";
import { Section } from "@/components/ui/Section";
import { Timeline } from "@/components/ui/Timeline";
import { FaqSection } from "@/components/sections/FaqSection";
import { PageHero } from "@/components/sections/PageHero";
import { PassPlans } from "@/components/sections/PassPlans";

export const metadata: Metadata = buildMetadata({
  title: "Pricing",
  description:
    "Arrivo gives you free journeys every month. Buy a pack of journeys or a single journey with one payment, no renewal.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(pricingFaqs)} />
      <PageHero eyebrow={pricingHead.eyebrow} title={pricingHead.title} intro={pricingHead.intro} />
      {/* The provider is shared by the picker next to the heading and the cards below it. */}
      <PriceEstimateProvider>
        <Section
          id="plans"
          title="Choose your journeys"
          intro="Prices are in US dollars and include taxes. See an estimate in your own currency. Pay once, no renewal."
          aside={<EstimatePicker />}
        >
          {/* The ticket in the address is read in the browser, so the rest of the page stays static. */}
          <Suspense fallback={<div className="min-h-[40rem]" aria-hidden="true" />}>
            <PassPlans />
          </Suspense>
        </Section>
      </PriceEstimateProvider>
      <Section id="how-to-pay" title="How paying works" tone="muted">
        <Timeline steps={payHow} />
      </Section>
      <FaqSection id="billing-faq" eyebrow="Questions" title="About paying">
        <FaqList items={pricingFaqs} />
      </FaqSection>
    </>
  );
}
