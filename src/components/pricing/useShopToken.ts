"use client";

import { useSyncExternalStore } from "react";
import { shopTokenFrom } from "@/lib/passes";

/** Kept while the page is open: following a link inside the page changes the part after the #. */
let kept: string | null = null;

const read = (): string | null => {
  kept = shopTokenFrom(window.location.hash) ?? kept;
  return kept;
};

const subscribe = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};

/** The signed link the app opened the website with, or null for everyone else. */
export const useShopToken = (): string | null => useSyncExternalStore(subscribe, read, () => null);
