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
          {failed ? "The payment did not go through" : "Thank you. We have your payment."}
        </Heading>
        {failed ? (
          <>
            <p className="text-muted-foreground">No money was taken for this attempt. Open Arrivo, go to Profile, then Subscription, to try again, or use a different card or UPI app.</p>
            <div>
              <Button href="/support" variant="outline">
                Get help with payments
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">
              Go back to the Arrivo app. Your journeys are added within a minute. If you do not see them yet, open Profile, then Subscription, and pull down to refresh.
            </p>
            <p className="text-muted-foreground">An invoice is emailed to you by Dodo Payments. This was a one-time payment, so there is nothing to cancel.</p>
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
