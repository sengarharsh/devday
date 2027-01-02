const ListRow = ({
  children,
  onClick,
  muted = false,
  className = "",
  title,
}) => {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={`dd-list-row dd-list-row-btn ${muted ? "dd-list-row-muted" : ""} ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      className={`dd-list-row ${muted ? "dd-list-row-muted" : ""} ${className}`}
    >
      {children}
    </div>
  );
};

export default ListRow;
