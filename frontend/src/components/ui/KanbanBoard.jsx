import { useRef, useState } from "react";

/**
 * Reusable drag-and-drop Kanban board primitive.
 * Keeps status mappings and API mutations strictly outside this component.
 */
const KanbanBoard = ({
  columns = [],
  getItemId,
  isItemBusy = () => false,
  onMoveItem,
  renderCard,
  ariaLabel = "Kanban board",
  loading = false,
  loadingText = "Loading board...",
  columnMinWidth = "250px",
}) => {
  const [dragMeta, setDragMeta] = useState(null);
  const [dropColumnKey, setDropColumnKey] = useState(null);
  const dragMetaRef = useRef(null);

  if (loading) {
    return (
      <div className="dd-loading">
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
        {loadingText}
      </div>
    );
  }

  const resetDragState = () => {
    dragMetaRef.current = null;
    setDragMeta(null);
    setDropColumnKey(null);
  };

  const handleDragStart = (e, item, sourceColumnKey) => {
    if (isItemBusy(item)) {
      e.preventDefault();
      return;
    }
    const id = getItemId(item);
    const meta = { id, sourceColumnKey };
    dragMetaRef.current = meta;
    setDragMeta(meta);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(id));
    }
  };

  const handleColumnDragOver = (e, columnKey) => {
    if (!dragMetaRef.current) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "move";
    }
    if (dropColumnKey !== columnKey) {
      setDropColumnKey(columnKey);
    }
  };

  const handleColumnDragLeave = (e, columnKey) => {
    if (!e.currentTarget.contains(e.relatedTarget) && dropColumnKey === columnKey) {
      setDropColumnKey(null);
    }
  };

  const handleColumnDrop = (e, targetColumnKey) => {
    e.preventDefault();
    const meta = dragMetaRef.current;
    resetDragState();
    if (!meta || !onMoveItem) return;
    if (meta.sourceColumnKey === targetColumnKey) return;
    onMoveItem(meta.id, targetColumnKey, meta.sourceColumnKey);
  };

  return (
    <div className="dd-kanban-scroll" role="region" aria-label={ariaLabel}>
      <div
        className="dd-kanban-grid"
        style={{
          gridTemplateColumns: `repeat(${columns.length}, minmax(${columnMinWidth}, 1fr))`,
        }}
      >
        {columns.map((column) => {
          const isDropTarget =
            dropColumnKey === column.key &&
            dragMeta?.sourceColumnKey !== column.key;

          return (
            <section
              key={column.key}
              className={`dd-kanban-col ${isDropTarget ? "is-drop-target" : ""}`}
              aria-label={`${column.label} column, ${column.items.length} items`}
              onDragOver={(e) => handleColumnDragOver(e, column.key)}
              onDragLeave={(e) => handleColumnDragLeave(e, column.key)}
              onDrop={(e) => handleColumnDrop(e, column.key)}
            >
              <div className="dd-kanban-col-header">
                <h3 className="dd-kanban-col-title">{column.label}</h3>
                <span className="dd-mono small dd-text-muted">
                  {column.items.length}
                </span>
              </div>

              <div className="dd-kanban-col-body">
                {column.items.length === 0 ? (
                  <div className="dd-kanban-empty">
                    {column.emptyMessage || "No items"}
                  </div>
                ) : (
                  column.items.map((item) => {
                    const id = getItemId(item);
                    const busy = isItemBusy(item);
                    const isDragging = dragMeta?.id === id;

                    return (
                      <article
                        key={id}
                        className={`dd-kanban-card ${
                          isDragging ? "is-dragging" : ""
                        } ${busy ? "is-busy" : ""}`}
                        draggable={!busy}
                        aria-busy={busy}
                        aria-grabbed={isDragging}
                        onDragStart={(e) =>
                          handleDragStart(e, item, column.key)
                        }
                        onDragEnd={resetDragState}
                      >
                        {renderCard(item, {
                          columnKey: column.key,
                          isBusy: busy,
                          isDragging,
                        })}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

export default KanbanBoard;
