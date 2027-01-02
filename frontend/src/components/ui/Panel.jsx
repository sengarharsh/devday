const Panel = ({
  title,
  subtitle,
  meta,
  actions,
  children,
  flush = false,
  className = "",
}) => {
  const hasHeader = title || subtitle || meta || actions;

  return (
    <section className={`dd-panel ${className}`}>
      {hasHeader && (
        <div className="dd-panel-header">
          <div className="min-w-0">
            {title && <h2 className="dd-panel-title">{title}</h2>}
            {subtitle && <p className="dd-panel-subtitle">{subtitle}</p>}
          </div>
          {(meta || actions) && (
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {meta}
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={flush ? "" : "dd-panel-body"}>{children}</div>
    </section>
  );
};

export default Panel;
