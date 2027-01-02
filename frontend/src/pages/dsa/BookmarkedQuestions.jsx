import { useState, useEffect, useMemo } from "react";
import {
  getBookmarkedDSAQuestions,
  updateDSAQuestionStatus,
  deleteDSAQuestion,
} from "../../api/api";
import Panel from "../../components/ui/Panel";
import ErrorBanner from "../../components/ui/ErrorBanner";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import QuestionFilterBar from "./QuestionFilterBar";
import QuestionList from "./QuestionList";
import AddQuestionModal from "./AddQuestionModal";
import {
  DSA_STATUS_OPTIONS,
  isDSASolvedStatus,
} from "../../utils/statusHelpers";

const BOOKMARKED_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All status" },
  { value: "SOLVED_ALL", label: "Solved (all)" },
  { value: "UNSOLVED", label: "Unsolved" },
  ...DSA_STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
];

const BookmarkedQuestions = ({
  onSelectQuestionForCoach,
  onQuestionsChange,
  onSwitchTab,
  refreshTrigger = 0,
}) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("all");
  const [filterTopic, setFilterTopic] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchBookmarked = async () => {
      try {
        const data = await getBookmarkedDSAQuestions();
        if (cancelled) return;
        const bookmarked = (data || []).filter((q) => q.bookmarked);
        setQuestions(bookmarked);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load bookmarked questions from server."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchBookmarked();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger, retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleToggleBookmark = async (id) => {
    const question = questions.find((q) => q.id === id);
    if (!question) return;

    try {
      setProcessingId(id);
      setError(null);
      const updatedQuestion = await updateDSAQuestionStatus(id, {
        bookmarked: !question.bookmarked,
      });

      if (!updatedQuestion.bookmarked) {
        setQuestions((prev) => prev.filter((q) => q.id !== id));
      } else {
        setQuestions((prev) =>
          prev.map((q) => (q.id === id ? updatedQuestion : q))
        );
      }
      if (onQuestionsChange) onQuestionsChange();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update bookmark status."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    const question = questions.find((q) => q.id === id);
    if (!question || !nextStatus || question.status === nextStatus) return;

    try {
      setProcessingId(id);
      setError(null);
      const updatedQuestion = await updateDSAQuestionStatus(id, {
        status: nextStatus,
      });

      setQuestions((prev) =>
        prev.map((q) => (q.id === id ? updatedQuestion : q))
      );
      if (onQuestionsChange) onQuestionsChange();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update question status."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!questionToDelete) return;
    const id = questionToDelete.id;
    try {
      setProcessingId(id);
      setError(null);
      await deleteDSAQuestion(id);
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      if (onQuestionsChange) onQuestionsChange();
      setQuestionToDelete(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete question."
      );
      setQuestionToDelete(null);
    } finally {
      setProcessingId(null);
    }
  };

  const handleOpenEdit = (question) => {
    setEditingQuestion(question);
    setIsEditModalOpen(true);
  };

  const handleSaveEdited = (updatedQuestion) => {
    if (!updatedQuestion.bookmarked) {
      setQuestions((prev) => prev.filter((q) => q.id !== updatedQuestion.id));
    } else {
      setQuestions((prev) =>
        prev.map((q) => (q.id === updatedQuestion.id ? updatedQuestion : q))
      );
    }
    if (onQuestionsChange) onQuestionsChange();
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
        title="Bookmarked Questions"
        subtitle="Saved problems for quick revision."
        meta={
          <span className="dd-mono small dd-text-muted">
            {filteredQuestions.length} of {questions.length}
          </span>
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
          statusOptions={BOOKMARKED_STATUS_FILTER_OPTIONS}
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
            Loading bookmarked questions...
          </div>
        ) : (
          <QuestionList
            questions={filteredQuestions}
            emptyTitle={
              questions.length === 0
                ? "No bookmarked questions yet"
                : "No matching bookmarked questions"
            }
            emptyDescription={
              questions.length === 0
                ? "Save a question from the Question List to revisit it here."
                : "Try adjusting or resetting your filters."
            }
            emptyActionLabel={
              questions.length === 0
                ? onSwitchTab
                  ? "Open Question List"
                  : undefined
                : "Reset filters"
            }
            onEmptyAction={
              questions.length === 0
                ? onSwitchTab
                  ? () => onSwitchTab("questions")
                  : undefined
                : handleResetFilters
            }
            onStatusChange={handleStatusChange}
            onToggleBookmark={handleToggleBookmark}
            onEdit={handleOpenEdit}
            onRequestDelete={setQuestionToDelete}
            onSelectForCoach={onSelectQuestionForCoach}
            processingId={processingId}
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
          if (processingId === null) setQuestionToDelete(null);
        }}
        loading={Boolean(
          questionToDelete && processingId === questionToDelete.id
        )}
      />
    </>
  );
};

export default BookmarkedQuestions;
