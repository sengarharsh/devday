import {
  TASK_STATUS,
  TASK_STATUS_OPTIONS,
  getTaskStatusMeta,
} from "../../utils/statusHelpers";

const formatDateTime = (dateString) => {
  if (!dateString) return null;
  const d = new Date(dateString);
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const TaskItem = ({ task, onStatusChange, onDelete, isProcessing }) => {
  const isDaily = task.dailyTask || task.isDaily;
  const skillLabel = task.skill || task.category || "General";
  const statusValue = task.status || TASK_STATUS.PENDING;
  const statusMeta = getTaskStatusMeta(statusValue);
  const isCompleted = statusValue === TASK_STATUS.COMPLETED;

  return (
    <div
      className={`d-flex justify-content-between align-items-center p-3 rounded border gap-2 flex-wrap ${
        isCompleted ? "bg-light opacity-75" : "bg-white"
      }`}
    >
      <div className="d-flex align-items-center gap-3 flex-wrap">
        <span className={`badge ${statusMeta.badgeClass} px-2 py-1`}>
          {statusMeta.label}
        </span>
        <div>
          <div className={`mb-0 ${isCompleted ? "text-muted" : "fw-medium"}`}>
            {task.title}
          </div>
          {isCompleted && task.completedAt && (
            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
              Completed at {formatDateTime(task.completedAt)}
            </div>
          )}
        </div>
        <span className="badge bg-secondary-subtle text-secondary-emphasis">
          {skillLabel}
        </span>
        {isDaily && (
          <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
            Daily
          </span>
        )}
      </div>

      <div className="d-flex align-items-center gap-2">
        <select
          className="form-select form-select-sm w-auto"
          value={statusValue}
          onChange={(e) => onStatusChange(task, e.target.value)}
          disabled={isProcessing}
          aria-label={`Status for ${task.title}`}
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
          onClick={() => onDelete(task.id)}
          disabled={isProcessing}
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default TaskItem;
