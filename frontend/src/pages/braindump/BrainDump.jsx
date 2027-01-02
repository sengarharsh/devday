import { useState, useEffect, useRef } from "react";
import {
  getAllBrainDumps,
  createBrainDump,
  deleteBrainDump,
} from "../../api/api";
import PageHeader from "../../components/ui/PageHeader";
import Panel from "../../components/ui/Panel";
import ListRow from "../../components/ui/ListRow";
import EmptyState from "../../components/ui/EmptyState";
import ErrorBanner from "../../components/ui/ErrorBanner";
import ConfirmDialog from "../../components/ui/ConfirmDialog";

const formatDate = (dateString) => {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const BrainDump = () => {
  const [dumps, setDumps] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [dumpToDelete, setDumpToDelete] = useState(null);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const textareaRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const fetchBrainDumps = async () => {
      try {
        const data = await getAllBrainDumps();
        if (cancelled) return;
        const sorted = [...(data || [])].sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });
        setDumps(sorted);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load brain dumps from server."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchBrainDumps();
    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;

    try {
      setSubmitting(true);
      setError(null);
      const savedDump = await createBrainDump({ content: content.trim() });
      setDumps((prev) => [savedDump, ...prev]);
      setContent("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to save brain dump."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!dumpToDelete) return;
    const id = dumpToDelete.id;
    try {
      setProcessingId(id);
      setError(null);
      await deleteBrainDump(id);
      setDumps((prev) => prev.filter((d) => d.id !== id));
      setDumpToDelete(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete brain dump."
      );
      setDumpToDelete(null);
    } finally {
      setProcessingId(null);
    }
  };

  const handleFocusComposer = () => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div className="dd-stack-5">
      <PageHeader
        title="Brain Dump"
        subtitle="Capture rough thoughts, ideas, and reminders. Saved newest first."
      />

      <ErrorBanner message={error} onRetry={handleRetry} retrying={loading} />

      {/* Writing area first */}
      <Panel title="New note">
        <form onSubmit={handleSave}>
          <div className="mb-3">
            <label htmlFor="brainDumpContent" className="form-label">
              Note
            </label>
            <textarea
              ref={textareaRef}
              id="brainDumpContent"
              className="form-control"
              rows="4"
              placeholder="Write anything on your mind..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={submitting}
              style={{ lineHeight: 1.6 }}
            />
          </div>
          <div className="d-flex justify-content-end">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !content.trim()}
            >
              {submitting ? "Saving..." : "Save note"}
            </button>
          </div>
        </form>
      </Panel>

      {/* Saved notes */}
      <Panel
        title="Saved notes"
        meta={
          <span className="dd-mono small dd-text-muted">
            {dumps.length} {dumps.length === 1 ? "note" : "notes"}
          </span>
        }
        flush
      >
        {loading ? (
          <div className="dd-loading">
            <span
              className="spinner-border spinner-border-sm"
              role="status"
              aria-hidden="true"
            />
            Loading notes...
          </div>
        ) : dumps.length === 0 ? (
          <EmptyState
            title="No notes saved yet"
            description="Write a thought in the box above and save it to keep a running list."
            actionLabel="Write a note"
            onAction={handleFocusComposer}
          />
        ) : (
          <div>
            {dumps.map((dump) => {
              const isDeleting = processingId === dump.id;
              return (
                <ListRow key={dump.id}>
                  <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                    <div className="flex-grow-1 min-w-0">
                      <p
                        className="mb-2"
                        style={{
                          whiteSpace: "pre-wrap",
                          lineHeight: 1.65,
                          maxWidth: "72ch",
                        }}
                      >
                        {dump.content}
                      </p>
                      <span className="dd-mono small dd-text-muted">
                        {formatDate(dump.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm flex-shrink-0"
                      onClick={() => setDumpToDelete(dump)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </ListRow>
              );
            })}
          </div>
        )}
      </Panel>

      <ConfirmDialog
        isOpen={Boolean(dumpToDelete)}
        title="Delete note"
        message="Delete this note? This action cannot be undone."
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (processingId === null) setDumpToDelete(null);
        }}
        loading={Boolean(dumpToDelete && processingId === dumpToDelete.id)}
      />
    </div>
  );
};

export default BrainDump;
