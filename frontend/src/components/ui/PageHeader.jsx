const PageHeader = ({ title, subtitle, action, className = "" }) => {
  return (
    <header className={`dd-page-header ${className}`}>
      <div className="min-w-0">
        <h1 className="dd-page-title">{title}</h1>
        {subtitle && <p className="dd-page-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </header>
  );
};

export default PageHeader;
