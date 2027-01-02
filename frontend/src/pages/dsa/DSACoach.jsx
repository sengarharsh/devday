import { useState } from "react";
import {
  getDifficultyBadgeClass,
  formatDifficultyLabel,
} from "../../utils/statusHelpers";
import Panel from "../../components/ui/Panel";
import ErrorBanner from "../../components/ui/ErrorBanner";

const DSACoach = ({ selectedQuestion, onClearSelectedQuestion }) => {
  const [input, setInput] = useState("");
  const [showProblemStatement, setShowProblemStatement] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "coach",
      text: "This view is a preview of the planned DSA Coach.\n\nPaste a problem statement or describe your approach to preview the conversation layout. No AI model is connected yet.",
    },
  ]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const now = Date.now();
    const userMessage = {
      id: `${now}-user`,
      role: "user",
      text: input.trim(),
    };

    const coachReply = {
      id: `${now}-coach`,
      role: "coach",
      text: "AI coaching is not yet connected. Once connected, it is planned to cover problem breakdown, guiding hints, complexity trade-offs, and debugging.",
    };

    setMessages((prev) => [...prev, userMessage, coachReply]);
    setInput("");
  };

  return (
    <Panel
      title="DSA Coach"
      subtitle="Step-by-step practice companion (placeholder)"
      meta={<span className="dd-badge dd-badge-notice">Not connected</span>}
      flush
    >
      <div className="px-4 pt-3">
        <ErrorBanner
          variant="notice"
          message="DSA Coach is not yet connected to an AI backend. Messages sent here stay in this browser tab and receive a static placeholder reply."
        />
      </div>

      {selectedQuestion && (
        <div
          className="mx-4 mt-3 p-3 rounded border"
          style={{
            backgroundColor: "var(--dd-bg)",
            borderColor: "var(--dd-divider)",
          }}
        >
          <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
            <div className="d-flex align-items-center gap-2 flex-wrap min-w-0">
              <span className="dd-badge dd-badge-outline">Active problem</span>
              <span className="fw-medium">
                {selectedQuestion.questionNumber != null && (
                  <span className="dd-mono dd-text-muted me-2">
                    #{selectedQuestion.questionNumber}
                  </span>
                )}
                {selectedQuestion.title}
              </span>
              {selectedQuestion.topic && (
                <span className="dd-badge dd-badge-neutral">
                  {selectedQuestion.topic}
                </span>
              )}
              {selectedQuestion.difficulty && (
                <span
                  className={getDifficultyBadgeClass(selectedQuestion.difficulty)}
                >
                  {formatDifficultyLabel(selectedQuestion.difficulty)}
                </span>
              )}
            </div>

            <div className="d-flex align-items-center gap-2 flex-shrink-0">
              {selectedQuestion.problemStatement && (
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowProblemStatement((prev) => !prev)}
                  aria-expanded={showProblemStatement}
                >
                  {showProblemStatement ? "Hide problem" : "View problem"}
                </button>
              )}
              {onClearSelectedQuestion && (
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={onClearSelectedQuestion}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {showProblemStatement && selectedQuestion.problemStatement && (
            <div
              className="mt-3 p-3 rounded border small"
              style={{
                backgroundColor: "var(--dd-surface)",
                borderColor: "var(--dd-divider)",
                maxHeight: "180px",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                lineHeight: "1.6",
              }}
            >
              {selectedQuestion.problemStatement}
            </div>
          )}
        </div>
      )}

      <div
        className="px-4 py-4 d-flex flex-column gap-3"
        style={{ minHeight: "320px", maxHeight: "480px", overflowY: "auto" }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`d-flex ${
              msg.role === "user"
                ? "justify-content-end"
                : "justify-content-start"
            }`}
          >
            <div
              className="px-3 py-2 border small"
              style={{
                maxWidth: "min(620px, 85%)",
                borderRadius: "var(--dd-radius-control)",
                whiteSpace: "pre-line",
                lineHeight: "1.55",
                backgroundColor:
                  msg.role === "user"
                    ? "var(--dd-accent)"
                    : "var(--dd-bg)",
                borderColor:
                  msg.role === "user"
                    ? "var(--dd-accent)"
                    : "var(--dd-divider)",
                color: msg.role === "user" ? "#FFFFFF" : "var(--dd-text)",
              }}
            >
              {msg.role === "coach" && (
                <div className="fw-semibold dd-text-muted mb-1" style={{ fontSize: "0.75rem" }}>
                  Coach placeholder
                </div>
              )}
              {msg.text}
            </div>
          </div>
        ))}
      </div>

      <div
        className="px-4 py-3 border-top"
        style={{ backgroundColor: "var(--dd-bg)" }}
      >
        <form onSubmit={handleSend} className="d-flex gap-2">
          <label htmlFor="dsaCoachInput" className="dd-sr-only">
            Message for DSA Coach preview
          </label>
          <input
            id="dsaCoachInput"
            type="text"
            className="form-control"
            placeholder="Write a question or approach to preview..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary flex-shrink-0"
            disabled={!input.trim()}
          >
            Send
          </button>
        </form>
      </div>
    </Panel>
  );
};

export default DSACoach;
