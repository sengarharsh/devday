import { useState } from "react";
import { createDSAQuestion, updateDSAQuestion } from "../../api/api";
import { DSA_STATUS } from "../../utils/statusHelpers";
import Modal from "../../components/ui/Modal";
import ErrorBanner from "../../components/ui/ErrorBanner";

const QuestionFormModal = ({ onClose, onSave, editingQuestion }) => {
  const [questionNumber, setQuestionNumber] = useState(
    editingQuestion?.questionNumber != null
      ? String(editingQuestion.questionNumber)
      : ""
  );
  const [title, setTitle] = useState(editingQuestion?.title || "");
  const [topic, setTopic] = useState(editingQuestion?.topic || "");
  const [difficulty, setDifficulty] = useState(
    editingQuestion?.difficulty?.toLowerCase() || ""
  );
  const [problemStatement, setProblemStatement] = useState(
    editingQuestion?.problemStatement || ""
  );
  const [notes, setNotes] = useState(editingQuestion?.notes || "");

  const [submitting, setSubmitting] = useState(false);
  const [submitType, setSubmitType] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSaveQuestion = async (isBookmarked) => {
    if (submitting) return;

    const nextErrors = {};
    if (!title.trim()) {
      nextErrors.title = "Question title is required.";
    }
    if (!problemStatement.trim()) {
      nextErrors.problemStatement = "Problem statement is required.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const parsedQuestionNumber = questionNumber.trim()
      ? parseInt(questionNumber.trim(), 10)
      : null;

    const payload = {
      title: title.trim(),
      questionNumber: isNaN(parsedQuestionNumber) ? null : parsedQuestionNumber,
      topic: topic.trim() || null,
      difficulty: difficulty || null,
      problemStatement: problemStatement.trim(),
      notes: notes.trim() || null,
      status: editingQuestion
        ? editingQuestion.status || DSA_STATUS.NEW
        : DSA_STATUS.NEW,
      bookmarked:
        isBookmarked !== undefined
          ? isBookmarked
          : editingQuestion
          ? editingQuestion.bookmarked
          : false,
    };

    try {
      setSubmitting(true);
      setSubmitType(isBookmarked && !editingQuestion ? "bookmark" : "save");
      setError(null);

      const saved = editingQuestion
        ? await updateDSAQuestion(editingQuestion.id, payload)
        : await createDSAQuestion(payload);

      if (onSave) {
        onSave(saved);
      }
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to save question. Please try again."
      );
    } finally {
      setSubmitting(false);
      setSubmitType(null);
    }
  };

  return (
    <Modal
      isOpen
      onClose={handleClose}
      title={editingQuestion ? "Edit DSA question" : "Add DSA question"}
      size="lg"
      disabled={submitting}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSaveQuestion(
            editingQuestion ? editingQuestion.bookmarked : false
          );
        }}
        noValidate
      >
        <div className="dd-modal-body">
          {error && <ErrorBanner message={error} className="mb-3" />}

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-8">
              <label htmlFor="dsaTitle" className="form-label">
                Question title <span className="dd-text-danger">*</span>
              </label>
              <input
                id="dsaTitle"
                type="text"
                className={`form-control ${fieldErrors.title ? "is-invalid" : ""}`}
                placeholder="e.g. Two Sum"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) {
                    setFieldErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "dsaTitleError" : undefined}
                autoFocus
              />
              {fieldErrors.title && (
                <div id="dsaTitleError" className="invalid-feedback">
                  {fieldErrors.title}
                </div>
              )}
            </div>

            <div className="col-12 col-md-4">
              <label htmlFor="dsaNumber" className="form-label">
                Question number
              </label>
              <input
                id="dsaNumber"
                type="text"
                inputMode="numeric"
                className="form-control dd-mono"
                placeholder="e.g. 1"
                value={questionNumber}
                onChange={(e) => setQuestionNumber(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label htmlFor="dsaTopic" className="form-label">
                Topic
              </label>
              <input
                id="dsaTopic"
                type="text"
                className="form-control"
                placeholder="e.g. Arrays & Hashing"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="dsaDifficulty" className="form-label">
                Difficulty
              </label>
              <select
                id="dsaDifficulty"
                className="form-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                disabled={submitting}
              >
                <option value="">Select difficulty</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="dsaStatement" className="form-label">
              Problem statement <span className="dd-text-danger">*</span>
            </label>
            <textarea
              id="dsaStatement"
              className={`form-control ${
                fieldErrors.problemStatement ? "is-invalid" : ""
              }`}
              rows="5"
              placeholder="Include description, examples, constraints, and edge cases..."
              value={problemStatement}
              onChange={(e) => {
                setProblemStatement(e.target.value);
                if (fieldErrors.problemStatement) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    problemStatement: undefined,
                  }));
                }
              }}
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.problemStatement)}
              aria-describedby={
                fieldErrors.problemStatement ? "dsaStatementError" : undefined
              }
            />
            {fieldErrors.problemStatement && (
              <div id="dsaStatementError" className="invalid-feedback">
                {fieldErrors.problemStatement}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="dsaNotes" className="form-label">
              Notes / tips <span className="dd-text-muted fw-normal">(optional)</span>
            </label>
            <textarea
              id="dsaNotes"
              className="form-control"
              rows="2"
              placeholder="Key observations, approach ideas, complexity notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={submitting}
            />
          </div>
        </div>

        <div className="dd-modal-footer">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>

          {!editingQuestion && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => handleSaveQuestion(true)}
              disabled={submitting}
            >
              {submitting && submitType === "bookmark"
                ? "Saving..."
                : "Bookmark & Save"}
            </button>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting && submitType === "save"
              ? "Saving..."
              : editingQuestion
              ? "Update question"
              : "Save question"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const AddQuestionModal = ({
  isOpen,
  onClose,
  onSave,
  editingQuestion = null,
}) => {
  if (!isOpen) return null;

  return (
    <QuestionFormModal
      key={editingQuestion?.id ?? "new"}
      onClose={onClose}
      onSave={onSave}
      editingQuestion={editingQuestion}
    />
  );
};

export default AddQuestionModal;
