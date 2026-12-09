import DataState from "../../components/DataState";
import StatusPill from "../../components/StatusPill";
import { ringBackground } from "../../lib/occupancy";
import type { ConsoleData } from "../useConsoleData";

/** Ring chart of room statuses with a legend. */
export default function OccupancyCard({ data }: { data: ConsoleData }) {
  const { occupancy, summary } = data;
  return (
    <section className="card" aria-labelledby="occupancy-title">
      <header className="card__head">
        <div>
          <p className="kicker">Rooms by status</p>
          <h2 id="occupancy-title">Occupancy</h2>
        </div>
        <span className="note">Live status</span>
      </header>
      <DataState loading={summary.isLoading} error={summary.error} empty={occupancy.total === 0}>
        <div className="occupancy">
          <div
            className="ring"
            style={{ background: ringBackground(occupancy) }}
            role="img"
            aria-label={`${occupancy.occupied} of ${occupancy.total} rooms occupied`}
          >
            <div className="ring__center">
              <span className="ring__value">{occupancy.percent}%</span>
              <span className="ring__caption">occupied</span>
            </div>
          </div>
          <ul className="legend">
            {occupancy.tallies.map(({ status, count }) => (
              <li key={status}>
                <StatusPill value={status} />
                <span className="legend__count">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </DataState>
      <p className="footnote">Occupancy counts occupied rooms against all rooms, including rooms out of service.</p>
    </section>
  );
}
