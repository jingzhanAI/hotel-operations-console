import DataState from "../../components/DataState";
import LoadMoreButton from "../../components/LoadMoreButton";
import StatusPill from "../../components/StatusPill";
import { formatDateTime } from "../../lib/dates";
import { humanize } from "../../lib/labels";
import type { ConsoleData } from "../useConsoleData";

/** Housekeeping tasks ordered by due time (ordering is done by the API). */
export default function TasksCard({ data }: { data: ConsoleData }) {
  const { tasks } = data;
  return (
    <section className="card" aria-labelledby="tasks-title">
      <header className="card__head">
        <div>
          <p className="kicker">Housekeeping</p>
          <h2 id="tasks-title">Task list</h2>
        </div>
        <span className="note">Earliest due first · local time</span>
      </header>
      <DataState loading={tasks.isLoading} error={tasks.error} empty={!tasks.data?.length}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Room</th>
                <th scope="col">Due (local)</th>
                <th scope="col">Assignee</th>
                <th scope="col">Priority</th>
                <th scope="col">Progress</th>
              </tr>
            </thead>
            <tbody>
              {(tasks.data ?? []).map((task) => (
                <tr key={task.taskId}>
                  <td>
                    <span className="primary">{humanize(task.taskType)}</span>
                    <span className="secondary">{task.taskId}</span>
                  </td>
                  <td>{task.roomId ?? <span className="muted">No room</span>}</td>
                  <td>{formatDateTime(task.dueTime)}</td>
                  <td>{task.assignedTo ?? <span className="muted">Unassigned</span>}</td>
                  <td>
                    <StatusPill value={task.priority} />
                  </td>
                  <td>
                    <StatusPill value={task.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataState>
      <LoadMoreButton hasMore={tasks.hasMore} loading={tasks.isLoading} onLoadMore={tasks.fetchMore} />
    </section>
  );
}
