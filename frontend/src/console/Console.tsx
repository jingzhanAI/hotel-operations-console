import { useState } from "react";
import type { User } from "../api/types";
import BrandMark from "../components/BrandMark";
import Icon, { type IconName } from "../components/Icon";
import Sprig from "../components/Sprig";
import { formatDay, parseIsoDay, toIsoDay } from "../lib/dates";
import { humanize, initialsOf } from "../lib/labels";
import ArrivalsCard from "./parts/ArrivalsCard";
import FiguresRow from "./parts/FiguresRow";
import OccupancyCard from "./parts/OccupancyCard";
import RoomBoard from "./parts/RoomBoard";
import TasksCard from "./parts/TasksCard";
import { useConsoleData, type ViewId } from "./useConsoleData";

const VIEWS: Array<{ id: ViewId; label: string; icon: IconName; kicker: string; title: string; lead: string }> = [
  {
    id: "overview",
    label: "Overview",
    icon: "overview",
    kicker: "Operations overview",
    title: "Today across the property.",
    lead: "Occupancy, arrivals, and room readiness for the selected date.",
  },
  {
    id: "rooms",
    label: "Rooms",
    icon: "rooms",
    kicker: "Room status",
    title: "Every room, right now.",
    lead: "Current status for each room, with search and filters.",
  },
  {
    id: "arrivals",
    label: "Arrivals",
    icon: "arrivals",
    kicker: "Front desk",
    title: "Who is arriving next.",
    lead: "Confirmed reservations checking in within the selected window.",
  },
  {
    id: "housekeeping",
    label: "Housekeeping",
    icon: "housekeeping",
    kicker: "Housekeeping",
    title: "Work in progress.",
    lead: "Open and completed tasks, earliest due first.",
  },
];

/** The signed-in workspace: navigation, shared date controls, and the active view. */
export default function Console({ user, onSignOut }: { user?: User; onSignOut?: () => void }) {
  const [view, setView] = useState<ViewId>("overview");
  const [day, setDay] = useState(() => toIsoDay());
  const [windowDays, setWindowDays] = useState(7);
  const [refreshNote, setRefreshNote] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const data = useConsoleData(view, day, windowDays);
  const current = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  const displayName = user ? (user.fullName ?? user.username) : undefined;

  async function refresh() {
    setRefreshing(true);
    setRefreshNote("");
    const ok = await data.refreshAll();
    setRefreshNote(ok ? "Updated just now." : "Some sections could not be updated; see the messages below.");
    setRefreshing(false);
  }

  const nav = VIEWS.map((v) => (
    <button
      key={v.id}
      type="button"
      className={`nav-link${v.id === view ? " is-active" : ""}`}
      aria-current={v.id === view ? "page" : undefined}
      onClick={() => setView(v.id)}
    >
      <Icon name={v.icon} />
      <span>{v.label}</span>
    </button>
  ));

  const arrivals = (compact: boolean) => (
    <ArrivalsCard
      data={data}
      day={day}
      windowDays={windowDays}
      onWindowChange={setWindowDays}
      onOpenAll={compact ? () => setView("arrivals") : undefined}
    />
  );

  return (
    <div className="console">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <aside className="side">
        <BrandMark />
        <nav className="side__nav" aria-label="Sections">
          {nav}
        </nav>
        <div className="side__foot">
          <Sprig />
          <p>
            Calm operations,
            <br />
            <em>one shift at a time.</em>
          </p>
        </div>
      </aside>

      <div className="main">
        <header className="bar">
          <span className="bar__crumb">
            Console <span aria-hidden="true">/</span> {current.label}
          </span>
          <span className="bar__end">
            <span className="chip">Read-only</span>
            {user && (
              <span className="who">
                <span className="who__name">{displayName}</span>
                <span className="who__role">{humanize(user.role)}</span>
              </span>
            )}
            <span className="avatar" aria-hidden="true">
              {initialsOf(displayName ?? "Hotel Operations")}
            </span>
            {onSignOut && (
              <button type="button" className="link-btn" onClick={onSignOut}>
                Sign out
              </button>
            )}
          </span>
        </header>
        <nav className="mobile-nav" aria-label="Sections (compact)">
          {nav}
        </nav>

        <main id="content" className="content">
          <div className="page-head">
            <div>
              <p className="kicker">{current.kicker}</p>
              <h1>{current.title}</h1>
              <p className="lead">{current.lead}</p>
            </div>
            <button type="button" className="btn btn--ghost" onClick={() => void refresh()} disabled={refreshing}>
              <Icon name="refresh" size={16} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          <div className="context">
            <span className="context__day">
              <Icon name="calendar" size={16} />
              {formatDay(day, "long")}
            </span>
            <label className="field field--inline">
              Reference date
              <input
                type="date"
                value={day}
                onChange={(e) => {
                  if (parseIsoDay(e.target.value)) {
                    setDay(e.target.value);
                  }
                }}
              />
            </label>
          </div>
          <p className="refresh-note" role="status">
            {refreshNote}
          </p>

          {view === "overview" && (
            <>
              <FiguresRow data={data} day={day} windowDays={windowDays} />
              <div className="split">
                <OccupancyCard data={data} />
                <aside className="hero">
                  <Sprig className="sprig--hero" />
                  <p className="kicker">Readiness</p>
                  <p className="hero__statement">
                    Rooms ready,
                    <br />
                    guests expected,
                    <br />
                    <em>nothing overlooked.</em>
                  </p>
                  <p className="hero__fact">
                    {data.summary.data && !data.summary.error
                      ? `${data.occupancy.dirty} rooms need cleaning and ${data.occupancy.maintenance} are out of service.`
                      : "Readiness appears once room data has loaded."}
                  </p>
                  <button type="button" className="link-btn" onClick={() => setView("rooms")}>
                    Open the room board <Icon name="arrow" size={16} />
                  </button>
                </aside>
              </div>
              {arrivals(true)}
            </>
          )}
          {view === "rooms" && (
            <>
              <OccupancyCard data={data} />
              <RoomBoard data={data} />
            </>
          )}
          {view === "arrivals" && arrivals(false)}
          {view === "housekeeping" && <TasksCard data={data} />}

          <footer className="foot">
            <span>Hotel Operations Console</span>
            <span>Showing records your role is allowed to see.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
