import type { Metadata } from "next";
import { AdminMealTest } from "@/components/account/AdminMealTest";
import { AdminPlaceTest } from "@/components/account/AdminPlaceTest";
import { AdminPushTest } from "@/components/account/AdminPushTest";

export const metadata: Metadata = { title: "Push test" };

export default function AccountAdminPushTestPage() {
  return (
    <>
      <AdminPushTest />
      <AdminMealTest />
      <AdminPlaceTest />
    </>
  );
}
