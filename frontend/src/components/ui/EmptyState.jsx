const EmptyState = ({
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = "outline-secondary",
  compact = false,
}) => {
  return (
    <div
      className={`text-center ${compact ? "py-4 px-3" : "py-5 px-4"}`}
    >
      {title && (
        <p className="fw-medium mb-1" style={{ fontSize: "0.9375rem" }}>
          {title}
        </p>
      )}
      {description && (
        <p className="dd-text-muted small mb-0" style={{ maxWidth: "420px", margin: "0 auto" }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-3">
          <button
            type="button"
            className={`btn btn-sm btn-${actionVariant}`}
            onClick={onAction}
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
};

export default EmptyState;
