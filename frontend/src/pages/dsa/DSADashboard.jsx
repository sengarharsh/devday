import { useMemo } from "react";
import {
  getDSAStatusMeta,
  getDifficultyBadgeClass,
  formatDifficultyLabel,
  isDSASolvedStatus,
} from "../../utils/statusHelpers";
import Panel from "../../components/ui/Panel";
import StatLine from "../../components/ui/StatLine";
import ListRow from "../../components/ui/ListRow";
import EmptyState from "../../components/ui/EmptyState";
import ErrorBanner from "../../components/ui/ErrorBanner";

const isToday = (dateString) => {
  if (!dateString) return false;
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const isSolvedToday = (q) => {
  if (!q || !isDSASolvedStatus(q.status)) return false;
  if (q.completedAt && isToday(q.completedAt)) return true;
  if (q.solvedAt && isToday(q.solvedAt)) return true;
  if (q.updatedAt && isToday(q.updatedAt)) return true;
  if (q.createdAt && isToday(q.createdAt)) return true;
  return false;
};

const DSADashboard = ({
  questions = [],
  loading = false,
  error = null,
  onRetry,
  onSelectQuestionForCoach,
  onOpenAddModal,
}) => {
  const total = questions.length;
  const completed = questions.filter((q) => isDSASolvedStatus(q.status)).length;
  const bookmarked = questions.filter((q) => q.bookmarked).length;
  const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const solvedToday = useMemo(() => {
    return questions.filter((q) => isSolvedToday(q));
  }, [questions]);

  const unsolvedQuestions = useMemo(() => {
    return questions.filter((q) => !isDSASolvedStatus(q.status)).slice(0, 3);
  }, [questions]);

  const difficulties = useMemo(() => {
    const build = (key, label) => ({
      key,
      label,
      total: questions.filter((q) => q.difficulty?.toLowerCase() === key).length,
      solved: questions.filter(
        (q) => q.difficulty?.toLowerCase() === key && isDSASolvedStatus(q.status)
      ).length,
    });
    return [
      build("easy", "Easy"),
      build("medium", "Medium"),
      build("hard", "Hard"),
    ];
  }, [questions]);

  const topTopics = useMemo(() => {
    const topicCounts = {};
    questions.forEach((q) => {
      if (q.topic && isDSASolvedStatus(q.status)) {
        topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
      }
    });
    return Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [questions]);

  const statItems = [
    { id: "total", label: "Total Questions", value: total },
    { id: "solved", label: "Solved", value: completed },
    { id: "solved-today", label: "Solved Today", value: solvedToday.length },
    { id: "bookmarked", label: "Bookmarked", value: bookmarked },
    { id: "completion", label: "Completion", value: `${completionPct}%` },
  ];

  return (
    <div className="dd-stack-4">
      <ErrorBanner message={error} onRetry={onRetry} retrying={loading} />

      {loading ? (
        <div className="dd-panel">
          <div className="dd-loading">
            <span
              className="spinner-border spinner-border-sm"
              role="status"
              aria-hidden="true"
            />
            Loading DSA dashboard...
          </div>
        </div>
      ) : (
        <>
          <StatLine items={statItems} />

          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <Panel
                title="Continue Practicing"
                meta={
                  unsolvedQuestions.length > 0 && (
                    <span className="dd-mono small dd-text-muted">
                      {unsolvedQuestions.length} next up
                    </span>
                  )
                }
                flush
                className="h-100"
              >
                {unsolvedQuestions.length === 0 ? (
                  <EmptyState
                    compact
                    title={
                      total === 0
                        ? "No questions added yet"
                        : "All questions solved"
                    }
                    description={
                      total === 0
                        ? "Add your first DSA question to start tracking progress."
                        : "Add another question to keep practicing."
                    }
                    actionLabel={onOpenAddModal ? "Add question" : undefined}
                    actionVariant="primary"
                    onAction={onOpenAddModal}
                  />
                ) : (
                  <div>
                    {unsolvedQuestions.map((q) => {
                      const statusMeta = getDSAStatusMeta(q.status);
                      return (
                        <ListRow
                          key={q.id}
                          onClick={
                            onSelectQuestionForCoach
                              ? () => onSelectQuestionForCoach(q)
                              : undefined
                          }
                          title="Open in DSA Coach"
                        >
                          <div className="d-flex justify-content-between align-items-center gap-3">
                            <div className="min-w-0">
                              <div className="fw-medium text-truncate">
                                {q.questionNumber != null && (
                                  <span className="dd-mono dd-text-muted me-2">
                                    #{q.questionNumber}
                                  </span>
                                )}
                                {q.title}
                              </div>
                              <div className="d-flex gap-2 flex-wrap mt-2">
                                <span className={statusMeta.badgeClass}>
                                  {statusMeta.label}
                                </span>
                                {q.topic && (
                                  <span className="dd-badge dd-badge-neutral">
                                    {q.topic}
                                  </span>
                                )}
                                {q.difficulty && (
                                  <span
                                    className={getDifficultyBadgeClass(
                                      q.difficulty
                                    )}
                                  >
                                    {formatDifficultyLabel(q.difficulty)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="small dd-text-accent fw-medium flex-shrink-0">
                              Coach
                            </span>
                          </div>
                        </ListRow>
                      );
                    })}
                  </div>
                )}
              </Panel>
            </div>

            <div className="col-12 col-lg-6">
              <Panel
                title="Difficulty Breakdown"
                meta={
                  <span className="dd-mono small dd-text-muted">
                    {completed}/{total} solved
                  </span>
                }
                className="h-100"
              >
                {total === 0 ? (
                  <EmptyState
                    compact
                    title="No difficulty data yet"
                    description="Add questions to see Easy, Medium, and Hard progress."
                  />
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {difficulties.map((d) => {
                      const pct =
                        d.total > 0 ? Math.round((d.solved / d.total) * 100) : 0;
                      return (
                        <div key={d.key}>
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className={getDifficultyBadgeClass(d.key)}>
                              {d.label}
                            </span>
                            <span className="dd-mono small dd-text-muted">
                              {d.solved}/{d.total} ({pct}%)
                            </span>
                          </div>
                          <div className="dd-progress">
                            <div
                              className="dd-progress-fill"
                              role="progressbar"
                              style={{ width: `${pct}%` }}
                              aria-label={`${d.label} solved percentage`}
                              aria-valuenow={pct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <Panel title="Top Topics (Solved)" flush className="h-100">
                {topTopics.length === 0 ? (
                  <EmptyState
                    compact
                    title="No solved topics yet"
                    description="Mark questions as Solved or Solved with Hint to see your top topics."
                  />
                ) : (
                  <div>
                    {topTopics.map(([topic, count], index) => (
                      <ListRow key={topic}>
                        <div className="d-flex justify-content-between align-items-center gap-3">
                          <div className="d-flex align-items-center gap-2 min-w-0">
                            <span className="dd-mono small dd-text-muted">
                              {index + 1}.
                            </span>
                            <span className="fw-medium text-truncate">
                              {topic}
                            </span>
                          </div>
                          <span className="dd-mono small dd-text-accent fw-medium flex-shrink-0">
                            {count} solved
                          </span>
                        </div>
                      </ListRow>
                    ))}
                  </div>
                )}
              </Panel>
            </div>

            <div className="col-12 col-lg-6">
              <Panel
                title="Solved Today"
                meta={
                  solvedToday.length > 0 && (
                    <span className="dd-mono small dd-text-muted">
                      {solvedToday.length}
                    </span>
                  )
                }
                flush
                className="h-100"
              >
                {solvedToday.length === 0 ? (
                  <EmptyState
                    compact
                    title="No questions solved today"
                    description="Solve a question from your list and update its status."
                  />
                ) : (
                  <div>
                    {solvedToday.map((q) => {
                      const statusMeta = getDSAStatusMeta(q.status);
                      return (
                        <ListRow key={q.id}>
                          <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
                            <span className="fw-medium text-truncate">
                              {q.questionNumber != null && (
                                <span className="dd-mono dd-text-muted me-2">
                                  #{q.questionNumber}
                                </span>
                              )}
                              {q.title}
                            </span>
                            <div className="d-flex align-items-center gap-2 flex-wrap flex-shrink-0">
                              <span className={statusMeta.badgeClass}>
                                {statusMeta.label}
                              </span>
                              {q.difficulty && (
                                <span
                                  className={getDifficultyBadgeClass(
                                    q.difficulty
                                  )}
                                >
                                  {formatDifficultyLabel(q.difficulty)}
                                </span>
                              )}
                            </div>
                          </div>
                        </ListRow>
                      );
                    })}
                  </div>
                )}
              </Panel>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DSADashboard;
