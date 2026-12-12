import type { Metadata } from "next";
import { AdminOffers } from "@/components/account/AdminOffers";

export const metadata: Metadata = { title: "Offers" };

// Admin-only screen, loaded in the browser after sign-in: there is no instant shell to validate.
export const instant = false;

export default function AccountAdminOffersPage() {
  return <AdminOffers />;
}
