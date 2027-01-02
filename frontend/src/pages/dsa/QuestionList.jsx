import { useState } from "react";
import {
  DSA_STATUS,
  DSA_STATUS_OPTIONS,
  getDSAStatusMeta,
  getDifficultyBadgeClass,
  formatDifficultyLabel,
  isDSASolvedStatus,
} from "../../utils/statusHelpers";
import ListRow from "../../components/ui/ListRow";
import EmptyState from "../../components/ui/EmptyState";

const QuestionList = ({
  questions = [],
  emptyTitle = "No questions found",
  emptyDescription = "Add a question to start tracking your practice.",
  emptyActionLabel,
  onEmptyAction,
  emptyActionVariant = "outline-secondary",
  onStatusChange,
  onToggleBookmark,
  onEdit,
  onRequestDelete,
  onSelectForCoach,
  processingId,
}) => {
  const [expandedId, setExpandedId] = useState(null);

  if (questions.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
        actionVariant={emptyActionVariant}
      />
    );
  }

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div>
      {questions.map((q) => {
        const isProcessing = processingId === q.id;
        const isExpanded = expandedId === q.id;
        const statusValue = q.status || DSA_STATUS.NEW;
        const statusMeta = getDSAStatusMeta(statusValue);
        const isSolved = isDSASolvedStatus(statusValue);
        const detailsId = `question-details-${q.id}`;

        return (
          <ListRow key={q.id} muted={isSolved && !isExpanded} className="p-0">
            <div className="px-4 py-3">
              <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                {/* Question summary & expand toggle */}
                <div className="min-w-0 flex-grow-1">
                  <button
                    type="button"
                    className="btn btn-link p-0 text-start text-decoration-none d-inline-flex align-items-baseline gap-2 flex-wrap"
                    style={{ color: "var(--dd-text)" }}
                    onClick={() => toggleExpand(q.id)}
                    aria-expanded={isExpanded}
                    aria-controls={detailsId}
                  >
                    <span
                      className={
                        isSolved ? "fw-medium dd-text-muted" : "fw-semibold"
                      }
                      style={{ fontSize: "0.9375rem" }}
                    >
                      {q.questionNumber != null && (
                        <span className="dd-mono dd-text-muted me-2">
                          #{q.questionNumber}
                        </span>
                      )}
                      {q.title}
                    </span>
                    <span className="small dd-text-accent fw-medium text-nowrap">
                      {isExpanded ? "Hide details" : "View problem"}
                    </span>
                  </button>

                  <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
                    <span className={statusMeta.badgeClass}>
                      {statusMeta.label}
                    </span>
                    {q.topic && (
                      <span className="dd-badge dd-badge-neutral">
                        {q.topic}
                      </span>
                    )}
                    {q.difficulty && (
                      <span className={getDifficultyBadgeClass(q.difficulty)}>
                        {formatDifficultyLabel(q.difficulty)}
                      </span>
                    )}
                    {q.notes && (
                      <span className="small dd-text-muted">Has notes</span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="d-flex align-items-center gap-2 flex-wrap flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-sm d-inline-flex align-items-center gap-1"
                    style={
                      q.bookmarked
                        ? {
                            backgroundColor: "var(--dd-highlight-bg)",
                            borderColor: "var(--dd-highlight-border)",
                            color: "var(--dd-text)",
                          }
                        : {
                            backgroundColor: "var(--dd-surface)",
                            borderColor: "var(--dd-divider)",
                            color: "var(--dd-muted)",
                          }
                    }
                    onClick={() => onToggleBookmark && onToggleBookmark(q.id)}
                    disabled={isProcessing}
                    aria-pressed={Boolean(q.bookmarked)}
                    aria-label={
                      q.bookmarked
                        ? `Remove bookmark for ${q.title}`
                        : `Bookmark ${q.title}`
                    }
                    title={q.bookmarked ? "Remove bookmark" : "Bookmark question"}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 16 16"
                      fill={q.bookmarked ? "currentColor" : "none"}
                      aria-hidden="true"
                    >
                      <path
                        d="M8 1.5l1.95 4 4.4.64-3.18 3.1.75 4.38L8 11.55l-3.92 2.07.75-4.38-3.18-3.1 4.4-.64L8 1.5z"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{q.bookmarked ? "Saved" : "Save"}</span>
                  </button>

                  {onEdit && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => onEdit(q)}
                      disabled={isProcessing}
                    >
                      Edit
                    </button>
                  )}

                  <label htmlFor={`dsa-status-${q.id}`} className="dd-sr-only">
                    Status for {q.title}
                  </label>
                  <select
                    id={`dsa-status-${q.id}`}
                    className="form-select form-select-sm w-auto"
                    value={statusValue}
                    onChange={(e) =>
                      onStatusChange && onStatusChange(q.id, e.target.value)
                    }
                    disabled={isProcessing}
                  >
                    {DSA_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  {onRequestDelete && (
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => onRequestDelete(q)}
                      disabled={isProcessing}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isExpanded && (
              <div
                id={detailsId}
                className="px-4 py-3 border-top"
                style={{ backgroundColor: "var(--dd-bg)" }}
              >
                <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-2">
                  <h3
                    className="fw-semibold mb-0"
                    style={{ fontSize: "0.875rem" }}
                  >
                    Problem statement
                  </h3>
                  {onSelectForCoach && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => onSelectForCoach(q)}
                    >
                      Open in DSA Coach
                    </button>
                  )}
                </div>

                <div
                  className="p-3 rounded border small"
                  style={{
                    backgroundColor: "var(--dd-surface)",
                    borderColor: "var(--dd-divider)",
                    whiteSpace: "pre-wrap",
                    lineHeight: "1.6",
                    maxHeight: "340px",
                    overflowY: "auto",
                  }}
                >
                  {q.problemStatement || (
                    <span className="dd-text-muted">
                      No problem statement provided for this question.
                    </span>
                  )}
                </div>

                {q.notes && (
                  <div className="mt-3">
                    <h3
                      className="fw-semibold mb-1"
                      style={{ fontSize: "0.8125rem" }}
                    >
                      Notes
                    </h3>
                    <div
                      className="p-3 rounded border small"
                      style={{
                        backgroundColor: "var(--dd-highlight-bg)",
                        borderColor: "var(--dd-highlight-border)",
                        color: "var(--dd-text)",
                        whiteSpace: "pre-wrap",
                        lineHeight: "1.55",
                      }}
                    >
                      {q.notes}
                    </div>
                  </div>
                )}
              </div>
            )}
          </ListRow>
        );
      })}
    </div>
  );
};

export default QuestionList;
