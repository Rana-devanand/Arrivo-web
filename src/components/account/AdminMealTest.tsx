"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Panel } from "@/components/ui/Panel";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { MEAL_CHOICES, parseAdminUsers, parseMealTestResult, type MealName } from "@/lib/admin";
import { useAccount } from "./AccountProvider";
import { AccountApiError, postJson } from "./accountApi";
import { AdminOnly } from "./AdminOnly";
import { ResourceView } from "./ResourceView";
import { useAccountResource } from "./useAccountResource";

type Message = { kind: "ok" | "error"; text: string };

/**
 * Admin only. Sends a meal question ("Have you had lunch?") to a person who has a journey running, right now, so the
 * buttons (Ate, Reply, Photo) and the update to their contacts can be tested without waiting for mealtime.
 */
export function AdminMealTest() {
  const { getToken } = useAccount();
  const users = useAccountResource("/admin/users", parseAdminUsers);
  const [userId, setUserId] = useState("");
  const [meal, setMeal] = useState<MealName | "">("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!userId) {
      setMessage({ kind: "error", text: "Choose a person first." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await postJson("/admin/meal-test", await getToken(), { userId, ...(meal ? { meal } : {}) }, parseMealTestResult);
      const phones = result.phones === 1 ? "1 phone" : `${result.phones} phones`;
      setMessage({
        kind: result.phones > 0 ? "ok" : "error",
        text:
          result.phones > 0
            ? `Asked about ${result.meal} on ${phones}. Answering tells ${result.contacts} ${result.contacts === 1 ? "contact" : "contacts"} on that journey.`
            : "The question is in their notification list, but no phone is registered for push.",
      });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof AccountApiError ? error.message : "We could not send the question. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminOnly>
      <Panel as="section" aria-labelledby="meal-test-title" className="mt-6 grid max-w-xl content-start gap-4">
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <Heading level={2} size={6} id="meal-test-title" className="text-muted-foreground">
            Meal question test
          </Heading>
          <p className="text-sm text-muted-foreground">
            Needs a journey running in the app (any length). The question uses the real flow, so the answer is sent to that journey&apos;s contacts.
          </p>
          <ResourceView state={users.state} onRetry={users.reload} loader="inline">
            {(list) => (
              <SearchSelect
                flat
                label="Traveller"
                searchLabel="Search name or email"
                value={userId || undefined}
                options={list.map((u) => ({ value: u.id, label: u.name || u.email || "No name yet", hint: u.name ? (u.email ?? undefined) : undefined }))}
                onChange={(id) => {
                  setUserId(id);
                  setMessage(null);
                }}
              />
            )}
          </ResourceView>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-xs font-semibold">Which meal</legend>
            <div className="flex flex-wrap gap-2">
              {MEAL_CHOICES.map((c) => (
                <button
                  key={c.value || "auto"}
                  type="button"
                  aria-pressed={meal === c.value}
                  onClick={() => setMeal(c.value)}
                  className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-semibold transition-colors ${meal === c.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary"}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Sending..." : "Send meal question"}
            </Button>
            <p role={message?.kind === "error" ? "alert" : "status"} aria-live="polite" className={`text-xs font-medium ${message?.kind === "error" ? "text-danger" : "text-success"}`}>
              {message?.text ?? ""}
            </p>
          </div>
        </form>
      </Panel>
    </AdminOnly>
  );
}
