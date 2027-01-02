import {
  TASK_STATUS,
  TASK_STATUS_OPTIONS,
  getTaskStatusMeta,
} from "../../utils/statusHelpers";
import ListRow from "../../components/ui/ListRow";

const formatTime = (dateString) => {
  if (!dateString) return null;
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const TaskItem = ({ task, onStatusChange, onRequestDelete, isProcessing }) => {
  const isDaily = task.dailyTask || task.isDaily;
  const skillLabel = task.skill || task.category || "General";
  const statusValue = task.status || TASK_STATUS.PENDING;
  const statusMeta = getTaskStatusMeta(statusValue);
  const isCompleted = statusValue === TASK_STATUS.COMPLETED;
  const completedTime = isCompleted ? formatTime(task.completedAt) : null;

  return (
    <ListRow muted={isCompleted}>
      <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
        <div className="min-w-0 flex-grow-1">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className={statusMeta.badgeClass}>{statusMeta.label}</span>
            <span className={isCompleted ? "dd-text-muted" : "fw-medium"}>
              {task.title}
            </span>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
            <span className="dd-badge dd-badge-neutral">{skillLabel}</span>
            {isDaily && <span className="dd-badge dd-badge-outline">Daily</span>}
            {completedTime && (
              <span className="dd-mono small dd-text-muted">
                Completed {completedTime}
              </span>
            )}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          <label htmlFor={`task-status-${task.id}`} className="dd-sr-only">
            Status for {task.title}
          </label>
          <select
            id={`task-status-${task.id}`}
            className="form-select form-select-sm w-auto"
            value={statusValue}
            onChange={(e) => onStatusChange(task, e.target.value)}
            disabled={isProcessing}
          >
            {TASK_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => onRequestDelete(task)}
            disabled={isProcessing}
          >
            Delete
          </button>
        </div>
      </div>
    </ListRow>
  );
};

export default TaskItem;
