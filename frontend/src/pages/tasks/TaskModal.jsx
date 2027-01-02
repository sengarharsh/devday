import { useState } from "react";
import { TASK_STATUS } from "../../utils/statusHelpers";
import Modal from "../../components/ui/Modal";
import ErrorBanner from "../../components/ui/ErrorBanner";

const TaskModal = ({ isOpen, onClose, onTaskCreated, categories = [] }) => {
  const defaultSkill = categories[0] || "DSA";
  const [title, setTitle] = useState("");
  const [skill, setSkill] = useState(defaultSkill);
  const [dailyTask, setDailyTask] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [titleError, setTitleError] = useState(null);

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    setTitleError(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("Task title is required.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setTitleError(null);
      await onTaskCreated({
        title: trimmedTitle,
        skill,
        dailyTask,
        status: TASK_STATUS.PENDING,
      });
      setTitle("");
      setSkill(defaultSkill);
      setDailyTask(false);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || "Failed to create task."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add task"
      disabled={submitting}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="dd-modal-body">
          {error && <ErrorBanner message={error} className="mb-3" />}

          <div className="mb-3">
            <label htmlFor="taskTitle" className="form-label">
              Task title <span className="dd-text-danger">*</span>
            </label>
            <input
              id="taskTitle"
              type="text"
              className={`form-control ${titleError ? "is-invalid" : ""}`}
              placeholder="e.g., Practice Binary Search Tree"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              disabled={submitting}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? "taskTitleError" : undefined}
              autoFocus
            />
            {titleError && (
              <div id="taskTitleError" className="invalid-feedback">
                {titleError}
              </div>
            )}
          </div>

          <div className="mb-3">
            <label htmlFor="taskSkill" className="form-label">
              Category
            </label>
            <select
              id="taskSkill"
              className="form-select"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              disabled={submitting}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-check">
            <input
              type="checkbox"
              className="form-check-input"
              id="modalDailyTask"
              checked={dailyTask}
              onChange={(e) => setDailyTask(e.target.checked)}
              disabled={submitting}
            />
            <label className="form-check-label small" htmlFor="modalDailyTask">
              Mark as daily task
            </label>
          </div>
        </div>

        <div className="dd-modal-footer">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Add task"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TaskModal;
