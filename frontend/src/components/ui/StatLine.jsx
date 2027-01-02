const StatLine = ({ items = [], className = "" }) => {
  return (
    <div className={`dd-stat-line ${className}`}>
      {items.map((item) => (
        <div key={item.id || item.label} className="dd-stat-cell">
          <div className="dd-stat-label">{item.label}</div>
          <div className="dd-stat-value">{item.value}</div>
          {item.detail && <div className="dd-stat-detail">{item.detail}</div>}
        </div>
      ))}
    </div>
  );
};

export default StatLine;
