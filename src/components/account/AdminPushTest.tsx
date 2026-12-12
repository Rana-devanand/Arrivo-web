"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, fieldClass } from "@/components/ui/Field";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Panel";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { useNow } from "@/components/watch/useNow";
import {
  PUSH_BODY_MAX,
  PUSH_TITLE_MAX,
  devicePlatformLabel,
  parseAdminDevices,
  parseAdminUsers,
  parsePushResult,
  seenAgo,
  validatePushTest,
} from "@/lib/admin";
import { useAccount } from "./AccountProvider";
import { AccountApiError, postJson } from "./accountApi";
import { AdminOnly } from "./AdminOnly";
import { ResourceView } from "./ResourceView";
import { useAccountResource } from "./useAccountResource";

type Mode = "person" | "token";
type Message = { kind: "ok" | "error"; text: string };

/** The phones of the chosen person, so the admin picks one instead of copying a token out of the database. */
function Devices({ userId, deviceId, onPick }: { userId: string; deviceId: string; onPick: (id: string) => void }) {
  const now = useNow();
  const { state, reload } = useAccountResource(`/admin/users/${encodeURIComponent(userId)}/devices`, parseAdminDevices);
  return (
    <ResourceView state={state} onRetry={reload} loader="inline">
      {({ pushEnabled, devices }) => (
        <div className="grid gap-2">
          {!pushEnabled ? (
            <p role="alert" className="text-xs font-medium text-danger">
              Push is not set up on the server yet, so a test cannot be sent.
            </p>
          ) : null}
          {devices.length === 0 ? (
            <p className="text-sm text-muted-foreground">This person has no phone registered. They need to open the app once and allow notifications.</p>
          ) : (
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-xs font-semibold">Send to</legend>
              {[{ id: "", label: "All their phones", note: `${devices.length} registered` }, ...devices.map((d) => ({ id: d.id, label: devicePlatformLabel(d.platform), note: seenAgo(d.updatedAt, now) }))].map((o) => (
                <button
                  key={o.id || "all"}
                  type="button"
                  aria-pressed={deviceId === o.id}
                  onClick={() => onPick(o.id)}
                  className={`flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3 text-left text-sm transition-colors ${deviceId === o.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary"}`}
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Icon name={deviceId === o.id ? "check" : "phone"} className="size-4" />
                    {o.label}
                  </span>
                  <span className="text-xs">{o.note}</span>
                </button>
              ))}
            </fieldset>
          )}
        </div>
      )}
    </ResourceView>
  );
}

/**
 * Admin only. Pick a person, pick one of their phones (or all), write a short message and send it. The server finds the
 * push token itself, so nobody copies it out of the database. A token can still be pasted for a phone that is not tied to a person.
 */
export function AdminPushTest() {
  const { getToken } = useAccount();
  const users = useAccountResource("/admin/users", parseAdminUsers);
  const [mode, setMode] = useState<Mode>("person");
  const [userId, setUserId] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [token, setToken] = useState("");
  const [title, setTitle] = useState("Arrivo test");
  const [body, setBody] = useState("This is a test notification from the Arrivo admin.");
  const [buttons, setButtons] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const problem = validatePushTest({ mode, userId, token, title, body });
    if (problem) {
      setMessage({ kind: "error", text: problem });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const text = { title: title.trim(), body: body.trim(), ...(buttons ? { buttons: true } : {}) };
      const payload = mode === "person" ? { userId, ...(deviceId ? { deviceId } : {}), ...text } : { token: token.trim(), ...text };
      const result = await postJson("/admin/push-test", await getToken(), payload, parsePushResult);
      const good = result.attempted - result.rejected;
      setMessage(
        good > 0
          ? { kind: "ok", text: `Sent to ${good} ${good === 1 ? "phone" : "phones"}. It should arrive in a few seconds.` }
          : { kind: "error", text: "Firebase turned the phone away, so it was removed from the list. The person needs to open the app again." },
      );
      if (mode === "token") setToken("");
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof AccountApiError ? error.message : "We could not send the test. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminOnly>
      <Panel as="section" aria-labelledby="push-test-title" className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <form onSubmit={submit} className="grid content-start gap-4" noValidate>
          <Heading level={2} size={6} id="push-test-title" className="text-muted-foreground">
            Test notification
          </Heading>

          <div className="flex gap-2" role="group" aria-label="Who to send to">
            {(["person", "token"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setMessage(null);
                }}
                className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors ${mode === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary"}`}
              >
                {m === "person" ? "A person" : "A pasted token"}
              </button>
            ))}
          </div>

          {mode === "person" ? (
            <div className="grid gap-4">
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
                      setDeviceId("");
                      setMessage(null);
                    }}
                  />
                )}
              </ResourceView>
              {userId ? <Devices key={userId} userId={userId} deviceId={deviceId} onPick={setDeviceId} /> : null}
            </div>
          ) : (
            <Field label="Push token" hint="For a phone that is not tied to a person. It is sent once and never shown again.">
              <input value={token} onChange={(e) => setToken(e.target.value)} type="password" autoComplete="off" spellCheck={false} className={`${fieldClass} w-full font-mono`} />
            </Field>
          )}

          <Field label="Title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={PUSH_TITLE_MAX} className={`${fieldClass} w-full`} />
          </Field>
          <Field label="Message" hint={`${body.length} of ${PUSH_BODY_MAX} letters`}>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={PUSH_BODY_MAX} rows={3} className={`${fieldClass} w-full py-2`} />
          </Field>

          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 text-sm">
            <input type="checkbox" checked={buttons} onChange={(e) => setButtons(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
            <span>
              <span className="font-semibold">With answer buttons</span>
              <span className="block text-xs text-muted-foreground">Shows "I'm fine" and "Reply" (a small text box) in the notification. Answers stay on the phone for now.</span>
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Sending..." : "Send test"}
            </Button>
            <p role={message?.kind === "error" ? "alert" : "status"} aria-live="polite" className={`text-xs font-medium ${message?.kind === "error" ? "text-danger" : "text-success"}`}>
              {message?.text ?? ""}
            </p>
          </div>
        </form>

        <div className="grid content-start gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">How it will look</p>
          <div className="flex gap-3 rounded-2xl border border-border bg-secondary p-4">
            <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Icon name="bell" className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{title.trim() || "Title"}</p>
              <p className="break-words text-sm text-muted-foreground">{body.trim() || "Your message"}</p>
              {buttons ? (
                <div className="mt-3 flex flex-wrap gap-2" aria-hidden="true">
                  <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">I&apos;m fine</span>
                  <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">Reply</span>
                </div>
              ) : null}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Only a push is sent. Nothing is added to the person's notification list.</p>
        </div>
      </Panel>
    </AdminOnly>
  );
}
