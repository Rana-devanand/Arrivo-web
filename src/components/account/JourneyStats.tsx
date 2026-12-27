import { StatGrid } from "@/components/ui/StatGrid";
import type { JourneyCounts } from "@/lib/account";

type JourneyStatsProps = {
  counts: JourneyCounts;
  /** More journeys exist than were loaded, so the totals are "at least". */
  more: boolean;
};

/** Three numbers: journeys, completed, and in progress now. */
export function JourneyStats({ counts, more }: JourneyStatsProps) {
  return (
    <StatGrid
      stats={[
        { label: more ? "Latest journeys" : "Journeys", value: `${counts.total}${more ? "+" : ""}`, icon: "map" },
        { label: "Completed", value: String(counts.completed), icon: "checkCircle" },
        { label: "In progress", value: String(counts.inProgress), icon: "navigation" },
      ]}
    />
  );
}
