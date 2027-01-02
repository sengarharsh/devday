const formatTime = (date) => {
  if (!date) return "—";
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatMinutes = (minutes) => {
  if (!minutes && minutes !== 0) return "—";
  return `${minutes} mins`;
};

const ActivityTable = ({ groups = [], onRequestDelete, processingId }) => {
  return (
    <div>
      {groups.map(([dateLabel, items]) => {
        const groupMinutes = items.reduce(
          (sum, act) => sum + (act.duration ?? act.durationMinutes ?? 0),
          0
        );

        return (
          <div key={dateLabel}>
            <div className="dd-group-header d-flex justify-content-between align-items-center gap-2">
              <span>{dateLabel}</span>
              <span className="fw-normal">{formatMinutes(groupMinutes)}</span>
            </div>

            <div>
              {items.map((a, idx) => {
                const isDeleting = processingId === a.id;
                const isLast = idx === items.length - 1;
                const durationVal = a.duration ?? a.durationMinutes;

                return (
                  <div
                    key={a.id}
                    className={`d-flex gap-3 px-4 py-3 ${
                      isLast ? "" : "border-bottom"
                    }`}
                  >
                    {/* Timeline rail */}
                    <div
                      className="d-flex flex-column align-items-center flex-shrink-0"
                      style={{ width: "12px", paddingTop: "6px" }}
                      aria-hidden="true"
                    >
                      <span
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "999px",
                          backgroundColor: "var(--dd-accent)",
                          flexShrink: 0,
                        }}
                      />
                      {!isLast && (
                        <span
                          style={{
                            width: "1px",
                            flexGrow: 1,
                            backgroundColor: "var(--dd-divider)",
                            marginTop: "6px",
                          }}
                        />
                      )}
                    </div>

                    {/* Entry content */}
                    <div className="flex-grow-1 min-w-0 d-flex justify-content-between align-items-start gap-3 flex-wrap">
                      <div className="min-w-0 flex-grow-1">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="dd-mono small dd-text-muted">
                            {formatTime(a.createdAt || a.timestamp)}
                          </span>
                          <span className="dd-badge dd-badge-neutral">
                            {a.type}
                          </span>
                          <span className="fw-medium">{a.title}</span>
                        </div>

                        {a.topic && (
                          <div className="small dd-text-muted mt-1">
                            Topic: {a.topic}
                          </div>
                        )}

                        {a.notes && (
                          <p
                            className="small dd-text-muted mb-0 mt-1"
                            style={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}
                          >
                            {a.notes}
                          </p>
                        )}
                      </div>

                      <div className="d-flex align-items-center gap-3 flex-shrink-0">
                        <span className="dd-mono small fw-medium">
                          {formatMinutes(durationVal)}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => onRequestDelete(a)}
                          disabled={isDeleting}
                        >
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ActivityTable;
