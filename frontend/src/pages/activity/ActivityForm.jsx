import { useState } from "react";
import Modal from "../../components/ui/Modal";
import ErrorBanner from "../../components/ui/ErrorBanner";

const ACTIVITY_TYPES = ["DSA", "React", "Java", "Project", "Other"];

const parseMinutes = (input) => {
  if (!input && input !== 0) return NaN;
  if (typeof input === "number") return input > 0 ? Math.round(input) : NaN;
  const num = parseInt(String(input).trim().replace(/[^\d]/g, ""), 10);
  return isNaN(num) || num <= 0 ? NaN : num;
};

const ActivityForm = ({ isOpen, onClose, onAddActivity, submitting }) => {
  const [type, setType] = useState("DSA");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);

  const handleClose = () => {
    if (submitting) return;
    setFieldErrors({});
    setApiError(null);
    if (onClose) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!title.trim()) {
      nextErrors.title = "Activity title is required.";
    }

    const minutes = parseMinutes(duration);
    if (!String(duration).trim()) {
      nextErrors.duration = "Duration in minutes is required.";
    } else if (isNaN(minutes) || minutes <= 0) {
      nextErrors.duration = "Enter a positive number of minutes.";
    }

    setFieldErrors(nextErrors);
    setApiError(null);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await onAddActivity({
        type,
        title: title.trim(),
        topic: topic.trim() || null,
        duration: minutes,
        notes: notes.trim() || null,
      });

      setType("DSA");
      setTitle("");
      setTopic("");
      setDuration("");
      setNotes("");
      setFieldErrors({});
      setApiError(null);
      if (onClose) onClose();
    } catch (err) {
      setApiError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to save activity."
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add activity"
      disabled={submitting}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="dd-modal-body">
          {apiError && <ErrorBanner message={apiError} className="mb-3" />}

          <div className="mb-3">
            <label htmlFor="activityType" className="form-label">
              Activity type
            </label>
            <select
              id="activityType"
              className="form-select"
              value={type}
              onChange={(e) => setType(e.target.value)}
              disabled={submitting}
            >
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label htmlFor="activityTitle" className="form-label">
              Title <span className="dd-text-danger">*</span>
            </label>
            <input
              id="activityTitle"
              type="text"
              className={`form-control ${fieldErrors.title ? "is-invalid" : ""}`}
              placeholder="e.g. Solved Two Sum"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? "activityTitleError" : undefined
              }
              autoFocus
            />
            {fieldErrors.title && (
              <div id="activityTitleError" className="invalid-feedback">
                {fieldErrors.title}
              </div>
            )}
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label htmlFor="activityTopic" className="form-label">
                Topic
              </label>
              <input
                id="activityTopic"
                type="text"
                className="form-control"
                placeholder="e.g. Arrays"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="activityDuration" className="form-label">
                Duration (minutes) <span className="dd-text-danger">*</span>
              </label>
              <input
                id="activityDuration"
                type="number"
                min="1"
                className={`form-control dd-mono ${
                  fieldErrors.duration ? "is-invalid" : ""
                }`}
                placeholder="e.g. 45"
                value={duration}
                onChange={(e) => {
                  setDuration(e.target.value);
                  if (fieldErrors.duration) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      duration: undefined,
                    }));
                  }
                }}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.duration)}
                aria-describedby={
                  fieldErrors.duration ? "activityDurationError" : undefined
                }
              />
              {fieldErrors.duration && (
                <div id="activityDurationError" className="invalid-feedback">
                  {fieldErrors.duration}
                </div>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="activityNotes" className="form-label">
              Notes <span className="dd-text-muted fw-normal">(optional)</span>
            </label>
            <textarea
              id="activityNotes"
              className="form-control"
              rows="2"
              placeholder="e.g. Used HashMap approach"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={submitting}
            />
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
            {submitting ? "Adding..." : "Add activity"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ActivityForm;
