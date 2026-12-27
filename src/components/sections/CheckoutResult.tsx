"use client";

import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";

/** The payment partner adds `status` to the address when the visitor comes back. */
const FAILED = new Set(["failed", "cancelled", "canceled"]);

/** What to tell someone who has just paid (or tried to). Never claims the journeys are added: the app shows that. */
export function CheckoutResult() {
  const status = useSearchParams().get("status");
  const failed = status !== null && FAILED.has(status.toLowerCase());

  return (
    <Card className="mx-auto max-w-2xl" >
      <div role="status" aria-live="polite" className="grid gap-4">
        <Heading level={2} className="text-2xl">
          {failed ? "The payment did not go through" : "Check your plan and balance"}
        </Heading>
        {failed ? (
          <>
            <p className="text-muted-foreground">Check your payment status before trying again. You can return to Profile in Arrivo to review your balance and plan.</p>
            <div>
              <Button href="/support" variant="outline">
                Get help with payments
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">
              Go back to the Arrivo app. After payment is confirmed, your balance or Family Pack will update. If you do not see them yet, open Profile, then Journey passes, and pull down to refresh.
            </p>
            <p className="text-muted-foreground">Journey passes are one-time purchases. Family Pack renews annually until cancelled.</p>
            <div>
              <Button href="/account" variant="outline">
                View your account on the website
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
