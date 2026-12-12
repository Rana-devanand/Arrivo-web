"use client";

import { useState } from "react";
import type { Faq, FaqGroup } from "@/config/content";
import { Container } from "@/components/ui/Container";
import { FaqList } from "@/components/ui/FaqList";

type FaqExplorerProps = {
  groups: readonly FaqGroup[];
  items: readonly Faq[];
};

const ALL = "All";

/** One list of answers with a row of topics above it. "All" is shown first, so every answer is in the page for search engines. */
export function FaqExplorer({ groups, items }: FaqExplorerProps) {
  const [topic, setTopic] = useState<string>(ALL);
  const shown = topic === ALL ? items : items.filter((faq) => faq.group === topic);
  const topics = [ALL, ...groups];

  return (
    <section aria-label="Frequently asked questions" className="py-10 sm:py-14">
      <Container className="max-w-3xl">
        <div role="group" aria-label="Topic" className="flex flex-wrap justify-center gap-2">
          {topics.map((name) => {
            const active = name === topic;
            const count = name === ALL ? items.length : items.filter((faq) => faq.group === name).length;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(name)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight ${
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-secondary"
                }`}
              >
                {name}
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-primary-foreground/20" : "bg-secondary"}`}>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-6" aria-live="polite">
          <FaqList key={topic} items={shown} compact />
        </div>
      </Container>
    </section>
  );
}
