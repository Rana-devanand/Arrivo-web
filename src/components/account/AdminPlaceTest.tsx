"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, fieldClass } from "@/components/ui/Field";
import { Heading } from "@/components/ui/Heading";
import { Panel } from "@/components/ui/Panel";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { PLACE_SAMPLES, parseAdminUsers, parsePlaceTestResult } from "@/lib/admin";
import { useAccount } from "./AccountProvider";
import { AccountApiError, postJson } from "./accountApi";
import { AdminOnly } from "./AdminOnly";
import { ResourceView } from "./ResourceView";
import { useAccountResource } from "./useAccountResource";

type Message = { kind: "ok" | "error"; text: string };

/**
 * Admin only. Sends the "You are passing near ..." notification (a short fact and Wikipedia's picture) for a place the
 * admin names, to the chosen person's phones, so how it looks can be checked without driving past a landmark.
 */
export function AdminPlaceTest() {
  const { getToken } = useAccount();
  const users = useAccountResource("/admin/users", parseAdminUsers);
  const [userId, setUserId] = useState("");
  const [place, setPlace] = useState(PLACE_SAMPLES[0] ?? "Taj Mahal");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!userId) {
      setMessage({ kind: "error", text: "Choose a person first." });
      return;
    }
    if (place.trim().length < 2) {
      setMessage({ kind: "error", text: "Write the name of a place." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await postJson("/admin/place-test", await getToken(), { userId, place: place.trim() }, parsePlaceTestResult);
      const phones = result.phones === 1 ? "1 phone" : `${result.phones} phones`;
      setMessage({
        kind: result.phones > 0 ? "ok" : "error",
        text:
          result.phones > 0
            ? `Sent "${result.title}" to ${phones}${result.hasImage ? "" : " (this article has no picture)"}. Close the app on the phone to see the picture.`
            : "It is in their notification list, but no phone is registered for push.",
      });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof AccountApiError ? error.message : "We could not send it. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminOnly>
      <Panel as="section" aria-labelledby="place-test-title" className="mt-6 grid max-w-xl content-start gap-4">
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <Heading level={2} size={6} id="place-test-title" className="text-muted-foreground">
            Place on the way test
          </Heading>
          <p className="text-sm text-muted-foreground">
            Sends the &quot;passing near&quot; notification for a Wikipedia article, to the person&apos;s own phones. No journey is needed and nothing is counted against their limit.
          </p>
          <ResourceView state={users.state} onRetry={users.reload} loader="inline">
            {(list) => (
              <SearchSelect
                flat
                label="Person"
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
          <Field label="Place (Wikipedia article)">
            <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={100} className={`${fieldClass} w-full`} />
          </Field>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sample places">
            {PLACE_SAMPLES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={place === s}
                onClick={() => setPlace(s)}
                className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-semibold transition-colors ${place === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary"}`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Sending..." : "Send place notification"}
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
