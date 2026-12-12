"use client";

import { Suspense } from "react";
import { EstimatePicker } from "@/components/pricing/EstimatePicker";
import { PriceEstimateProvider } from "@/components/pricing/PriceEstimateProvider";
import { PassPlans } from "@/components/sections/PassPlans";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAccount } from "./AccountProvider";

/**
 * Journeys (FR-BIL-13): packs and single journeys, paid once. Signed in here, the person's own token starts the
 * secure payment, so no ticket is needed. Offers do not apply to journey passes.
 */
export function AccountPlan() {
  const { getToken } = useAccount();
  return (
    <PriceEstimateProvider>
      <div className="mb-6 max-w-sm">
        <EstimatePicker flat />
      </div>
      <Suspense fallback={<Skeleton className="h-[28rem]" />}>
        <PassPlans account={{ getToken }} />
      </Suspense>
    </PriceEstimateProvider>
  );
}
