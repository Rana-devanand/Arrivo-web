"use client";

import { useState } from "react";
import { useAccount } from "./AccountProvider";
import { AccountApiError, changeFamily } from "./accountApi";
import { ResourceView } from "./ResourceView";
import { useResource } from "./useResource";

type Entry = { id: string; label: string; accepted: boolean };
function parseFamily(value: unknown): Entry[] | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  const rows = data.members ?? data.invites;
  if (!Array.isArray(rows)) return null;
  const result: Entry[] = [];
  for (const row of rows) {
    const label = row?.email ?? row?.ownerName;
    if (typeof row?.id !== "string" || typeof label !== "string") return null;
    result.push({ id: row.id, label, accepted: row.status === "accepted" });
  }
  return result;
}

export function FamilyAccess({ owner }: { owner: boolean }) {
  const { auth, getToken, reloadBilling } = useAccount();
  const path = owner ? "/family" : "/family/invites";
  const email = auth.status === "signedIn" ? auth.user.email : "";
  const { state, reload } = useResource(getToken, auth.status === "signedIn", email + path, path, parseFamily);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const button = "rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50 hover:bg-secondary";

  async function change(action: "invite" | "withdraw" | "accept" | "decline", value: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await changeFamily(await getToken(), action, value);
      reload();
      if (action === "accept") reloadBilling();
    } catch (error) {
      setMessage(error instanceof AccountApiError ? error.message : "Could not update your Family Pack. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResourceView state={state} onRetry={reload} loader="inline">
      {(rows) => !owner && !rows.length ? null : (
        <section className="mb-6 rounded-3xl border border-border bg-card p-5 sm:p-7">
          <h2 className="font-heading text-xl font-bold">{owner ? `Family members · ${rows.length} of 2` : "Family invitations"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {owner && "Use the email on each person’s Arrivo account. They can accept in Arrivo. Accepted members stay until the plan ends. "}
            Joining a plan does not share anyone’s location.
          </p>
          {rows.map((entry) => (
            <div key={entry.id} className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <span className="mr-auto break-all">{entry.label}</span>
              {owner ? entry.accepted ? <span>Accepted</span> : (
                <button type="button" disabled={busy} className={button} onClick={() => change("withdraw",entry.id)}>Withdraw invite</button>
              ) : (
                <>
                  <button type="button" disabled={busy} className={button} onClick={() => change("decline",entry.id)}>Decline</button>
                  <button type="button" disabled={busy} className={button} onClick={() => change("accept",entry.id)}>Accept</button>
                </>
              )}
            </div>
          ))}
          {owner && rows.length < 2 && (
            <form className="mt-5 flex flex-wrap gap-3" onSubmit={(event) => {
              event.preventDefault();
              void change("invite", String(new FormData(event.currentTarget).get("email")).trim());
            }}>
              <input required type="email" name="email" maxLength={254} aria-label="Member email" placeholder="Member email" className="min-w-0 flex-1 basis-48 rounded-xl border border-border bg-background px-4 py-3"/>
              <button type="submit" disabled={busy} className="rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">Invite member</button>
            </form>
          )}
          {message && <p role="alert" className="mt-3 text-sm">{message}</p>}
        </section>
      )}
    </ResourceView>
  );
}
