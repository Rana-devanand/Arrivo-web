"use client";

import { Suspense } from "react";
import { EstimatePicker } from "@/components/pricing/EstimatePicker";
import { PriceEstimateProvider } from "@/components/pricing/PriceEstimateProvider";
import { PassPlans } from "@/components/sections/PassPlans";
import { Skeleton } from "@/components/ui/Skeleton";
import { FamilyAccess } from "./FamilyAccess";
import { SubscriptionCard } from "./SubscriptionCard";
import { ResourceView } from "./ResourceView";
import { useAccount } from "./AccountProvider";

/**
 * Journeys (FR-BIL-13): packs and single journeys, paid once. Signed in here, the person's own token starts the
 * secure payment, so no ticket is needed. Offers do not apply to journey passes.
 */
export function AccountPlan() {
  const { getToken, billing, reloadBilling } = useAccount();
  return (
    <PriceEstimateProvider>
      <ResourceView state={billing} onRetry={reloadBilling}>
        {(info) => (
          <>
            <div className="mb-6">
              <SubscriptionCard billing={info} showLink={false} />
            </div>
            {!info.familyOwner && <FamilyAccess owner={info.plan === "family"} />}
            {info.journeys?.unlimited ? (
              <p>Your subscription includes unlimited journeys. You do not need a pass.</p>
            ) : (
              <>
                <div className="mb-6 max-w-sm">
                  <EstimatePicker flat />
                </div>
                <Suspense fallback={<Skeleton className="h-[28rem]" />}>
                  <PassPlans account={{ getToken }} />
                </Suspense>
              </>
            )}
          </>
        )}
      </ResourceView>
    </PriceEstimateProvider>
  );
}
