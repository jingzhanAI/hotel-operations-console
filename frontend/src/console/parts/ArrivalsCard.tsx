import type { Reservation } from "../../api/types";
import DataState from "../../components/DataState";
import Icon from "../../components/Icon";
import LoadMoreButton from "../../components/LoadMoreButton";
import StatusPill from "../../components/StatusPill";
import { formatDay, nightsBetween, shiftDay } from "../../lib/dates";
import { humanize, initialsOf, pluralNights } from "../../lib/labels";
import type { ConsoleData } from "../useConsoleData";

const WINDOWS = [
  { days: 1, label: "Reference date only" },
  { days: 7, label: "Next 7 days" },
  { days: 30, label: "Next 30 days" },
];

function guestName(data: ConsoleData, r: Reservation): { name: string; detail?: string; initials: string } {
  const guest = r.guestId ? data.guestById.get(r.guestId) : undefined;
  if (guest) {
    const name = [guest.firstName, guest.lastName].filter(Boolean).join(" ") || guest.guestId;
    return { name, detail: guest.loyaltyLevel ? humanize(guest.loyaltyLevel) : undefined, initials: initialsOf(name) };
  }
  if (!r.guestId) {
    return { name: "No guest on file", initials: "—" };
  }
  if (data.guests.isLoading) {
    return { name: "Loading guest…", initials: "…" };
  }
  return { name: data.guestsForbidden ? "Guest hidden" : "Guest unavailable", initials: "—" };
}

/** Confirmed arrivals for the window, joined with guest and room details. */
export default function ArrivalsCard({
  data,
  day,
  windowDays,
  onWindowChange,
  onOpenAll,
}: {
  data: ConsoleData;
  day: string;
  windowDays: number;
  onWindowChange: (days: number) => void;
  /** When set, shows a link to the full arrivals view. */
  onOpenAll?: () => void;
}) {
  const { arrivals, arrivalCount, guests, guestsForbidden, arrivalRooms, roomById } = data;
  const lastDay = shiftDay(day, windowDays - 1);
  return (
    <section className="card" aria-labelledby="arrivals-title">
      <header className="card__head">
        <div>
          <p className="kicker">Front desk</p>
          <h2 id="arrivals-title">
            Arrivals <span className="count">{arrivalCount.error ? "—" : (arrivalCount.data?.count ?? "—")}</span>
          </h2>
        </div>
        <label className="field field--inline">
          Window
          <select value={windowDays} onChange={(e) => onWindowChange(Number(e.target.value))}>
            {WINDOWS.map((w) => (
              <option key={w.days} value={w.days}>
                {w.label}
              </option>
            ))}
          </select>
        </label>
      </header>
      <p className="caption">
        Confirmed reservations checking in {formatDay(day)}
        {windowDays > 1 ? ` to ${formatDay(lastDay)}` : ""}. Times of arrival are not recorded.
      </p>
      <DataState loading={arrivals.isLoading} error={arrivals.error} empty={!arrivals.data?.length}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Guest</th>
                <th scope="col">Room</th>
                <th scope="col">Stay</th>
                <th scope="col">Nights</th>
                <th scope="col">Room status</th>
              </tr>
            </thead>
            <tbody>
              {arrivals.data?.map((r) => {
                const guest = guestName(data, r);
                const room = r.roomId ? roomById.get(r.roomId) : undefined;
                return (
                  <tr key={r.reservationId}>
                    <td>
                      <div className="person">
                        <span className="avatar avatar--small" aria-hidden="true">
                          {guest.initials}
                        </span>
                        <div>
                          <span className="primary">{guest.name}</span>
                          <span className="secondary">
                            {guest.detail ? `${guest.detail} · ` : ""}
                            {r.reservationId}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="primary">{room?.roomNumber ?? r.roomId ?? "Not assigned"}</span>
                      <span className="secondary">{room ? humanize(room.roomType) : "—"}</span>
                    </td>
                    <td>
                      <span className="primary">{formatDay(r.checkIn)}</span>
                      <span className="secondary">until {formatDay(r.checkOut)}</span>
                    </td>
                    <td>{pluralNights(nightsBetween(r.checkIn, r.checkOut))}</td>
                    <td>
                      {room ? (
                        <StatusPill value={room.status} label={room.status === "CLEAN" ? "Ready" : undefined} />
                      ) : (
                        <StatusPill tone="neutral" label={arrivalRooms.isLoading ? "Loading…" : "Unknown"} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </DataState>
      {guestsForbidden ? (
        <p className="notice" role="status">
          Guest names are hidden for your role. Reservations are still listed.
        </p>
      ) : (
        guests.error && (
          <p className="notice notice--error" role="alert">
            Guest details could not be loaded. Reservations are still listed.
          </p>
        )
      )}
      {arrivalRooms.error && (
        <p className="notice notice--error" role="alert">
          Room status could not be loaded for some arrivals.
        </p>
      )}
      <LoadMoreButton hasMore={arrivals.hasMore} loading={arrivals.isLoading} onLoadMore={arrivals.fetchMore} />
      {onOpenAll && (
        <button type="button" className="link-btn" onClick={onOpenAll}>
          Open all arrivals <Icon name="arrow" size={16} />
        </button>
      )}
    </section>
  );
}
