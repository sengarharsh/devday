const ErrorBanner = ({
  message,
  onRetry,
  retrying = false,
  onDismiss,
  variant = "danger",
  className = "",
}) => {
  if (!message) return null;

  const variantClass =
    variant === "notice" ? "dd-banner-notice" : "dd-banner-danger";
  const role = variant === "notice" ? "status" : "alert";

  return (
    <div className={`dd-banner ${variantClass} ${className}`} role={role}>
      <span className="flex-grow-1">{message}</span>
      {(onRetry || onDismiss) && (
        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {onRetry && (
            <button
              type="button"
              className={`btn btn-sm ${
                variant === "notice"
                  ? "btn-outline-secondary"
                  : "btn-outline-danger"
              }`}
              onClick={onRetry}
              disabled={retrying}
            >
              {retrying ? "Retrying..." : "Retry"}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              className="btn-close"
              aria-label="Dismiss"
              onClick={onDismiss}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default ErrorBanner;
