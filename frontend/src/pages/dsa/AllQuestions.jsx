import { useState, useEffect, useMemo, useRef } from "react";
import {
  getAllDSAQuestions,
  updateDSAQuestionStatus,
  deleteDSAQuestion,
} from "../../api/api";
import Panel from "../../components/ui/Panel";
import ErrorBanner from "../../components/ui/ErrorBanner";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import KanbanBoard from "../../components/ui/KanbanBoard";
import QuestionFilterBar from "./QuestionFilterBar";
import QuestionList from "./QuestionList";
import AddQuestionModal from "./AddQuestionModal";
import {
  DSA_STATUS,
  DSA_STATUS_OPTIONS,
  getDifficultyBadgeClass,
  formatDifficultyLabel,
  isDSASolvedStatus,
} from "../../utils/statusHelpers";

const DSA_BOARD_COLUMNS = [
  { key: DSA_STATUS.NEW, label: "To do", emptyMessage: "No new questions" },
  {
    key: DSA_STATUS.IN_PROGRESS,
    label: "In progress",
    emptyMessage: "None in progress",
  },
  {
    key: DSA_STATUS.SOLVED_WITH_HINT,
    label: "Solved with hint",
    emptyMessage: "None solved with hint",
  },
  {
    key: DSA_STATUS.SOLVED,
    label: "Solved",
    emptyMessage: "No solved questions",
  },
];

const ALL_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All status" },
  { value: "SOLVED_ALL", label: "Solved (all)" },
  { value: "UNSOLVED", label: "Unsolved" },
  ...DSA_STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
];

const AllQuestions = ({
  onQuestionsChange,
  refreshTrigger,
  onSelectQuestionForCoach,
  onOpenAddModal,
}) => {
  const [questions, setQuestions] = useState([]);
  const [displayMode, setDisplayMode] = useState("board"); // "board" | "list"
  const [expandedBoardId, setExpandedBoardId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingIds, setProcessingIds] = useState(() => new Set());
  const processingIdsRef = useRef(new Set());

  const markProcessing = (id, active) => {
    if (active) {
      processingIdsRef.current.add(id);
    } else {
      processingIdsRef.current.delete(id);
    }
    setProcessingIds(new Set(processingIdsRef.current));
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("all");
  const [filterTopic, setFilterTopic] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState(null);

  const [retryCount, setRetryCount] = useState(0);

  const onQuestionsChangeRef = useRef(onQuestionsChange);
  useEffect(() => {
    onQuestionsChangeRef.current = onQuestionsChange;
  });

  useEffect(() => {
    let cancelled = false;

    const fetchQuestions = async () => {
      try {
        const data = await getAllDSAQuestions();
        if (cancelled) return;
        setQuestions(data || []);
        if (onQuestionsChangeRef.current) {
          onQuestionsChangeRef.current(data || []);
        }
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load questions from server."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchQuestions();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger, retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleStatusChange = async (id, nextStatus) => {
    const question = questions.find((q) => String(q.id) === String(id));
    if (!question || !nextStatus) return;
    const currentStatus = question.status || DSA_STATUS.NEW;
    if (
      currentStatus === nextStatus ||
      processingIdsRef.current.has(question.id)
    ) {
      return;
    }

    const previousQuestion = question;

    try {
      markProcessing(question.id, true);
      setError(null);
      setQuestions((prev) => {
        const optimistic = prev.map((q) =>
          q.id === question.id ? { ...q, status: nextStatus } : q
        );
        if (onQuestionsChangeRef.current) {
          onQuestionsChangeRef.current(optimistic);
        }
        return optimistic;
      });

      const updatedQuestion = await updateDSAQuestionStatus(question.id, {
        status: nextStatus,
      });

      setQuestions((prev) => {
        const updated = prev.map((q) =>
          q.id === question.id ? updatedQuestion : q
        );
        if (onQuestionsChangeRef.current) onQuestionsChangeRef.current(updated);
        return updated;
      });
    } catch (err) {
      setQuestions((prev) => {
        const reverted = prev.map((q) =>
          q.id === question.id ? previousQuestion : q
        );
        if (onQuestionsChangeRef.current) {
          onQuestionsChangeRef.current(reverted);
        }
        return reverted;
      });
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update question status. Reverted change."
      );
    } finally {
      markProcessing(question.id, false);
    }
  };

  const handleToggleBookmark = async (id) => {
    const question = questions.find((q) => q.id === id);
    if (!question || processingIdsRef.current.has(id)) return;

    try {
      markProcessing(id, true);
      setError(null);
      const updatedQuestion = await updateDSAQuestionStatus(id, {
        bookmarked: !question.bookmarked,
      });

      setQuestions((prev) => {
        const updated = prev.map((q) => (q.id === id ? updatedQuestion : q));
        if (onQuestionsChangeRef.current) onQuestionsChangeRef.current(updated);
        return updated;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update bookmark status."
      );
    } finally {
      markProcessing(id, false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!questionToDelete || processingIdsRef.current.has(questionToDelete.id)) {
      return;
    }
    const id = questionToDelete.id;
    try {
      markProcessing(id, true);
      setError(null);
      await deleteDSAQuestion(id);
      setQuestions((prev) => {
        const updated = prev.filter((q) => q.id !== id);
        if (onQuestionsChangeRef.current) onQuestionsChangeRef.current(updated);
        return updated;
      });
      setQuestionToDelete(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete question."
      );
      setQuestionToDelete(null);
    } finally {
      markProcessing(id, false);
    }
  };

  const handleOpenEdit = (question) => {
    setEditingQuestion(question);
    setIsEditModalOpen(true);
  };

  const handleSaveEdited = (updatedQuestion) => {
    setQuestions((prev) => {
      const updated = prev.map((q) =>
        q.id === updatedQuestion.id ? updatedQuestion : q
      );
      if (onQuestionsChangeRef.current) onQuestionsChangeRef.current(updated);
      return updated;
    });
    setEditingQuestion(null);
    setIsEditModalOpen(false);
  };

  const uniqueTopics = useMemo(() => {
    const set = new Set();
    questions.forEach((q) => {
      if (q.topic?.trim()) set.add(q.topic.trim());
    });
    return Array.from(set).sort();
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        q.title?.toLowerCase().includes(query) ||
        q.topic?.toLowerCase().includes(query) ||
        q.problemStatement?.toLowerCase().includes(query) ||
        q.notes?.toLowerCase().includes(query) ||
        (q.questionNumber != null && String(q.questionNumber).includes(query));

      const matchesDifficulty =
        filterDifficulty === "all" ||
        q.difficulty?.toLowerCase() === filterDifficulty.toLowerCase();

      const matchesTopic =
        filterTopic === "all" ||
        q.topic?.toLowerCase() === filterTopic.toLowerCase();

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "SOLVED_ALL" && isDSASolvedStatus(q.status)) ||
        (filterStatus === "UNSOLVED" && !isDSASolvedStatus(q.status)) ||
        q.status === filterStatus;

      return (
        matchesSearch && matchesDifficulty && matchesTopic && matchesStatus
      );
    });
  }, [questions, searchQuery, filterDifficulty, filterTopic, filterStatus]);

  const boardColumns = useMemo(() => {
    return DSA_BOARD_COLUMNS.map((col) => ({
      ...col,
      items: filteredQuestions.filter(
        (q) => (q.status || DSA_STATUS.NEW) === col.key
      ),
    }));
  }, [filteredQuestions]);

  const activeProcessingId = useMemo(() => {
    const first = processingIds.values().next();
    return first.done ? null : first.value;
  }, [processingIds]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    filterDifficulty !== "all" ||
    filterTopic !== "all" ||
    filterStatus !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setFilterDifficulty("all");
    setFilterTopic("all");
    setFilterStatus("all");
  };

  return (
    <>
      <Panel
        title="Question List"
        subtitle="Browse, filter, and manage all DSA questions."
        meta={
          <span className="dd-mono small dd-text-muted">
            {filteredQuestions.length} of {questions.length}
          </span>
        }
        actions={
          <div
            className="dd-view-switch"
            role="group"
            aria-label="DSA question view mode"
          >
            <button
              type="button"
              className={`dd-view-switch-btn ${
                displayMode === "list" ? "is-active" : ""
              }`}
              aria-pressed={displayMode === "list"}
              onClick={() => setDisplayMode("list")}
            >
              List
            </button>
            <button
              type="button"
              className={`dd-view-switch-btn ${
                displayMode === "board" ? "is-active" : ""
              }`}
              aria-pressed={displayMode === "board"}
              onClick={() => setDisplayMode("board")}
            >
              Board
            </button>
          </div>
        }
        flush
      >
        <QuestionFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterTopic={filterTopic}
          onTopicChange={setFilterTopic}
          uniqueTopics={uniqueTopics}
          filterDifficulty={filterDifficulty}
          onDifficultyChange={setFilterDifficulty}
          filterStatus={filterStatus}
          onStatusChange={setFilterStatus}
          statusOptions={ALL_STATUS_FILTER_OPTIONS}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        {error && (
          <div className="px-4 pt-3">
            <ErrorBanner
              message={error}
              onRetry={handleRetry}
              retrying={loading}
            />
          </div>
        )}

        {loading ? (
          <div className="dd-loading">
            <span
              className="spinner-border spinner-border-sm"
              role="status"
              aria-hidden="true"
            />
            Loading questions...
          </div>
        ) : displayMode === "board" ? (
          questions.length === 0 ? (
            <EmptyState
              title="No questions added yet"
              description="Add a DSA question to organize practice across To do, In progress, Solved with hint, and Solved."
              actionLabel={onOpenAddModal ? "Add question" : undefined}
              actionVariant="primary"
              onAction={onOpenAddModal}
            />
          ) : (
            <KanbanBoard
              columns={boardColumns}
              getItemId={(q) => q.id}
              isItemBusy={(q) => processingIds.has(q.id)}
              onMoveItem={(id, nextStatus) =>
                handleStatusChange(id, nextStatus)
              }
              ariaLabel="DSA questions Kanban board"
              columnMinWidth="230px"
              renderCard={(q, { isBusy }) => {
                const statusValue = q.status || DSA_STATUS.NEW;
                const isExpanded = expandedBoardId === q.id;
                const isSolved = isDSASolvedStatus(statusValue);

                return (
                  <div className="d-flex flex-column gap-2">
                    <div>
                      <button
                        type="button"
                        className="btn btn-link p-0 text-start text-decoration-none w-100"
                        style={{ color: "var(--dd-text)" }}
                        onClick={() =>
                          setExpandedBoardId((prev) =>
                            prev === q.id ? null : q.id
                          )
                        }
                        aria-expanded={isExpanded}
                      >
                        <div
                          className={`small ${
                            isSolved ? "dd-text-muted fw-medium" : "fw-semibold"
                          }`}
                          style={{ lineHeight: 1.4 }}
                        >
                          {q.questionNumber != null && (
                            <span className="dd-mono dd-text-muted me-1">
                              #{q.questionNumber}
                            </span>
                          )}
                          {q.title}
                        </div>
                      </button>

                      <div className="d-flex align-items-center gap-1 flex-wrap mt-2">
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
                          <span className="small dd-text-muted">Notes</span>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className="p-2 rounded border small"
                        style={{
                          backgroundColor: "var(--dd-bg)",
                          borderColor: "var(--dd-divider)",
                          whiteSpace: "pre-wrap",
                          maxHeight: "180px",
                          overflowY: "auto",
                        }}
                      >
                        <div className="mb-2">
                          {q.problemStatement || (
                            <span className="dd-text-muted">
                              No problem statement provided.
                            </span>
                          )}
                        </div>
                        {q.notes && (
                          <div
                            className="p-2 rounded border mb-2"
                            style={{
                              backgroundColor: "var(--dd-highlight-bg)",
                              borderColor: "var(--dd-highlight-border)",
                            }}
                          >
                            {q.notes}
                          </div>
                        )}
                        {onSelectQuestionForCoach && (
                          <button
                            type="button"
                            className="dd-inline-link"
                            onClick={() => onSelectQuestionForCoach(q)}
                          >
                            Open in DSA Coach
                          </button>
                        )}
                      </div>
                    )}

                    <div className="d-flex align-items-center gap-1 flex-wrap pt-2 border-top">
                      <button
                        type="button"
                        className="btn btn-sm d-inline-flex align-items-center gap-1"
                        style={
                          q.bookmarked
                            ? {
                                backgroundColor: "var(--dd-highlight-bg)",
                                borderColor: "var(--dd-highlight-border)",
                                color: "var(--dd-text)",
                                padding: "4px 8px",
                              }
                            : {
                                backgroundColor: "var(--dd-surface)",
                                borderColor: "var(--dd-divider)",
                                color: "var(--dd-muted)",
                                padding: "4px 8px",
                              }
                        }
                        onClick={() => handleToggleBookmark(q.id)}
                        disabled={isBusy}
                        aria-pressed={Boolean(q.bookmarked)}
                        aria-label={
                          q.bookmarked
                            ? `Remove bookmark for ${q.title}`
                            : `Bookmark ${q.title}`
                        }
                      >
                        <svg
                          width="12"
                          height="12"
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
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        style={{ padding: "4px 8px" }}
                        onClick={() => handleOpenEdit(q)}
                        disabled={isBusy}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm ms-auto"
                        style={{ padding: "4px 8px" }}
                        onClick={() => setQuestionToDelete(q)}
                        disabled={isBusy}
                      >
                        Delete
                      </button>

                      <div className="w-100 mt-1">
                        <label
                          htmlFor={`board-dsa-status-${q.id}`}
                          className="dd-sr-only"
                        >
                          Status for {q.title}
                        </label>
                        <select
                          id={`board-dsa-status-${q.id}`}
                          className="form-select form-select-sm w-100"
                          value={statusValue}
                          onChange={(e) =>
                            handleStatusChange(q.id, e.target.value)
                          }
                          disabled={isBusy}
                        >
                          {DSA_STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
          )
        ) : (
          <QuestionList
            questions={filteredQuestions}
            emptyTitle={
              questions.length === 0
                ? "No questions added yet"
                : "No matching questions"
            }
            emptyDescription={
              questions.length === 0
                ? "Add a DSA question to start building your practice list."
                : "Try adjusting or resetting your filters."
            }
            emptyActionLabel={
              questions.length === 0
                ? onOpenAddModal
                  ? "Add question"
                  : undefined
                : "Reset filters"
            }
            emptyActionVariant={questions.length === 0 ? "primary" : "outline-secondary"}
            onEmptyAction={
              questions.length === 0 ? onOpenAddModal : handleResetFilters
            }
            onStatusChange={handleStatusChange}
            onToggleBookmark={handleToggleBookmark}
            onEdit={handleOpenEdit}
            onRequestDelete={setQuestionToDelete}
            onSelectForCoach={onSelectQuestionForCoach}
            processingId={activeProcessingId}
          />
        )}
      </Panel>

      <AddQuestionModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveEdited}
        editingQuestion={editingQuestion}
      />

      <ConfirmDialog
        isOpen={Boolean(questionToDelete)}
        title="Delete question"
        message={
          questionToDelete
            ? `Delete "${questionToDelete.title}"? This action cannot be undone.`
            : ""
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!questionToDelete || !processingIds.has(questionToDelete.id)) {
            setQuestionToDelete(null);
          }
        }}
        loading={Boolean(
          questionToDelete && processingIds.has(questionToDelete.id)
        )}
      />
    </>
  );
};

export default AllQuestions;
