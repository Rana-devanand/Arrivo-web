"use client";

import { useEffect } from "react";

/**
 * Supabase sends people to the Site URL (the home page) with `?code=` when the sign-in return address is not on
 * its allowed list. If this browser started a sign-in (it holds the PKCE verifier), pass the code on to /account,
 * where the sign-in client finishes it. A stray `code` on the home page is left alone.
 */
export function AuthCodeForward() {
  useEffect(() => {
    if (window.location.pathname !== "/") return;
    const params = new URLSearchParams(window.location.search);
    if (!params.get("code")) return;
    try {
      const started = Object.keys(window.localStorage).some((k) => k.endsWith("-code-verifier"));
      if (started) window.location.replace(`/account${window.location.search}`);
    } catch {
      // Storage blocked: nothing to finish here.
    }
  }, []);
  return null;
}
