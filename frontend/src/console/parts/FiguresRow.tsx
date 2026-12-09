import Figure from "../../components/Figure";
import { formatDay } from "../../lib/dates";
import type { ConsoleData } from "../useConsoleData";

/** Headline figures for the selected reference date. */
export default function FiguresRow({ data, day, windowDays }: { data: ConsoleData; day: string; windowDays: number }) {
  const { occupancy, summary, arrivalCount, departureCount } = data;
  const summaryReady = summary.data !== undefined && !summary.error;
  return (
    <dl className="figures" aria-label="Key figures">
      <Figure
        icon="rooms"
        label="Occupancy"
        value={summaryReady ? `${occupancy.percent}%` : undefined}
        detail={summaryReady ? `${occupancy.occupied} of ${occupancy.total} rooms occupied` : "Waiting for room data"}
      />
      <Figure
        icon="arrivals"
        label="Arrivals"
        value={arrivalCount.error ? undefined : arrivalCount.data?.count}
        detail={windowDays === 1 ? "Confirmed for the reference date" : `Confirmed, next ${windowDays} days`}
      />
      <Figure
        icon="departures"
        label="Departures"
        value={departureCount.error ? undefined : departureCount.data?.count}
        detail={`In-house guests leaving ${formatDay(day)}`}
      />
      <Figure
        icon="ready"
        label="Ready rooms"
        value={summaryReady ? occupancy.clean : undefined}
        detail="Clean and available to assign"
      />
    </dl>
  );
}
