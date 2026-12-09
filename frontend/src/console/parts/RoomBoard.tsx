import { useMemo, useRef, useState } from "react";
import type { Room } from "../../api/types";
import DataState from "../../components/DataState";
import Icon from "../../components/Icon";
import LoadMoreButton from "../../components/LoadMoreButton";
import StatusPill from "../../components/StatusPill";
import { humanize, toneOf } from "../../lib/labels";
import type { ConsoleData } from "../useConsoleData";

const ALL = "ALL";

/** Searchable, filterable grid of rooms with a details dialog. */
export default function RoomBoard({ data }: { data: ConsoleData }) {
  const { rooms, occupancy } = data;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(ALL);
  const [floor, setFloor] = useState(ALL);
  const [selected, setSelected] = useState<Room>();
  const dialog = useRef<HTMLDialogElement>(null);

  const loaded = useMemo(() => rooms.data ?? [], [rooms.data]);
  const statuses = useMemo(
    () => [...new Set([...occupancy.tallies.map((t) => t.status), ...loaded.map((r) => r.status ?? "UNKNOWN")])],
    [occupancy.tallies, loaded],
  );
  const floors = useMemo(
    () => [...new Set(loaded.map((r) => r.floor).filter((f): f is number => f !== undefined))].sort((a, b) => a - b),
    [loaded],
  );
  const needle = query.trim().toLowerCase();
  const visible = loaded.filter(
    (r) =>
      (status === ALL || (r.status ?? "UNKNOWN") === status) &&
      (floor === ALL || String(r.floor) === floor) &&
      (!needle || [r.roomNumber, r.roomId, humanize(r.roomType)].join(" ").toLowerCase().includes(needle)),
  );

  function open(room: Room) {
    setSelected(room);
    dialog.current?.showModal();
  }

  return (
    <section className="card" aria-labelledby="rooms-title">
      <header className="card__head">
        <div>
          <p className="kicker">Housekeeping and front desk</p>
          <h2 id="rooms-title">Room board</h2>
        </div>
        <span className="note">Select a room for details</span>
      </header>
      <div className="toolbar">
        <label className="field field--search">
          <Icon name="search" size={16} />
          <span className="visually-hidden">Search rooms</span>
          <input
            type="search"
            placeholder="Search by number or type"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field field--inline">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value={ALL}>Any status</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="field field--inline">
          Floor
          <select value={floor} onChange={(e) => setFloor(e.target.value)}>
            <option value={ALL}>Any floor</option>
            {floors.map((f) => (
              <option key={f} value={String(f)}>
                Floor {f}
              </option>
            ))}
          </select>
        </label>
      </div>
      <DataState loading={rooms.isLoading} error={rooms.error} empty={visible.length === 0}>
        <ul className="tiles">
          {visible.map((room) => (
            <li key={room.roomId}>
              <button type="button" className={`tile tone-${toneOf(room.status)}`} onClick={() => open(room)}>
                <span className="tile__meta">Floor {room.floor ?? "—"}</span>
                <span className="tile__number">{room.roomNumber ?? room.roomId}</span>
                <span className="tile__type">{humanize(room.roomType)}</span>
                <StatusPill value={room.status} />
              </button>
            </li>
          ))}
        </ul>
      </DataState>
      <LoadMoreButton hasMore={rooms.hasMore} loading={rooms.isLoading} onLoadMore={rooms.fetchMore} />
      <p className="footnote">
        Search and filters apply to the {loaded.length} rooms loaded so far. Show more to include the rest.
      </p>

      <dialog ref={dialog} className="dialog" aria-labelledby="room-dialog-title">
        <p className="kicker">Room details</p>
        <h2 id="room-dialog-title">Room {selected?.roomNumber ?? selected?.roomId}</h2>
        <StatusPill value={selected?.status} />
        <dl className="details">
          <dt>Type</dt>
          <dd>{humanize(selected?.roomType)}</dd>
          <dt>Floor</dt>
          <dd>{selected?.floor ?? "—"}</dd>
          <dt>Reference</dt>
          <dd>{selected?.roomId}</dd>
        </dl>
        <p className="footnote">This console is read-only; status changes are made in the property system.</p>
        <form method="dialog">
          <button type="submit" className="btn btn--primary">
            Close
          </button>
        </form>
      </dialog>
    </section>
  );
}
