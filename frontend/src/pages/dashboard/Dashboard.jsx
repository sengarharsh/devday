import { useState, useEffect, useMemo } from "react";
import {
  getAllTasks,
  getAllDSAQuestions,
  getAllActivities,
} from "../../api/api";
import {
  TASK_STATUS,
  getTaskStatusMeta,
  getDSAStatusMeta,
  getDifficultyBadgeClass,
  formatDifficultyLabel,
  isDSASolvedStatus,
} from "../../utils/statusHelpers";
import PageHeader from "../../components/ui/PageHeader";
import Panel from "../../components/ui/Panel";
import ListRow from "../../components/ui/ListRow";
import EmptyState from "../../components/ui/EmptyState";
import ErrorBanner from "../../components/ui/ErrorBanner";
import ActivityHeatmapModal from "./ActivityHeatmapModal";
import { calculateStreak } from "../../utils/activityHeatmap";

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

const formatHoursAndMinutes = (totalMinutes) => {
  if (!totalMinutes || totalMinutes <= 0) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
};

const Dashboard = ({ onNavigate, refreshTrigger = 0 }) => {
  const [tasks, setTasks] = useState([]);
  const [dsaQuestions, setDsaQuestions] = useState([]);
  const [activities, setActivities] = useState([]);
  const [overviewTab, setOverviewTab] = useState("activity"); // "activity" | "breakdown" | "dsa"
  const [isHeatmapOpen, setIsHeatmapOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchDashboardData = async () => {
      try {
        const [tasksData, dsaData, activitiesData] = await Promise.all([
          getAllTasks(),
          getAllDSAQuestions(),
          getAllActivities(),
        ]);
        if (cancelled) return;
        setTasks(tasksData || []);
        setDsaQuestions(dsaData || []);
        setActivities(activitiesData || []);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load dashboard data from server."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger, retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  // Summary metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  ).length;
  const pendingTasks = totalTasks - completedTasks;

  const totalDSA = dsaQuestions.length;
  const solvedDSA = dsaQuestions.filter((q) =>
    isDSASolvedStatus(q.status)
  ).length;
  const bookmarkedDSA = dsaQuestions.filter((q) => q.bookmarked).length;
  const dsaCompletionPct =
    totalDSA > 0 ? Math.round((solvedDSA / totalDSA) * 100) : 0;

  // Use completedAt strictly (never createdAt) for DSA solved today
  const hasDSACompletedAt = useMemo(() => {
    return dsaQuestions.some((q) => Boolean(q.completedAt));
  }, [dsaQuestions]);

  const solvedTodayDSA = useMemo(() => {
    return dsaQuestions.filter(
      (q) =>
        isDSASolvedStatus(q.status) &&
        Boolean(q.completedAt) &&
        isToday(q.completedAt)
    ).length;
  }, [dsaQuestions]);

  const solvedTodayLabel =
    solvedDSA === 0
      ? "0 solved today"
      : hasDSACompletedAt
      ? `${solvedTodayDSA} solved today`
      : "Solved date unavailable";

  const solvedTodayValue =
    solvedDSA === 0 ? "0" : hasDSACompletedAt ? String(solvedTodayDSA) : "—";

  const todayActivities = useMemo(() => {
    return activities
      .filter((a) => isToday(a.createdAt))
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [activities]);

  const totalLearningMinutes = useMemo(() => {
    return todayActivities.reduce(
      (acc, a) => acc + (a.duration ?? a.durationMinutes ?? 0),
      0
    );
  }, [todayActivities]);

  const streak = useMemo(() => calculateStreak(activities), [activities]);

  // All pending tasks (not only daily tasks), newest first
  const pendingTaskList = useMemo(() => {
    return tasks
      .filter((t) => t.status !== TASK_STATUS.COMPLETED)
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [tasks]);

  const unsolvedQuestions = useMemo(() => {
    return dsaQuestions.filter((q) => !isDSASolvedStatus(q.status));
  }, [dsaQuestions]);

  const dsaDifficulty = useMemo(() => {
    const count = (level) => ({
      solved: dsaQuestions.filter(
        (q) =>
          q.difficulty?.toLowerCase() === level && isDSASolvedStatus(q.status)
      ).length,
      total: dsaQuestions.filter((q) => q.difficulty?.toLowerCase() === level)
        .length,
    });
    return [
      { key: "easy", label: "Easy", ...count("easy") },
      { key: "medium", label: "Medium", ...count("medium") },
      { key: "hard", label: "Hard", ...count("hard") },
    ];
  }, [dsaQuestions]);

  const categorySummary = useMemo(() => {
    const counts = {};
    const source = todayActivities.length > 0 ? todayActivities : activities;
    source.forEach((a) => {
      const cat = a.type || "Other";
      counts[cat] = (counts[cat] || 0) + (a.duration ?? a.durationMinutes ?? 0);
    });
    const total = Object.values(counts).reduce((sum, m) => sum + m, 0);
    return Object.entries(counts)
      .map(([category, minutes]) => ({
        category,
        minutes,
        pct: total > 0 ? Math.round((minutes / total) * 100) : 0,
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }, [todayActivities, activities]);

  const metricCards = [
    {
      id: "tasks",
      label: "Tasks",
      value: `${completedTasks}/${totalTasks}`,
      detail: `${pendingTasks} pending`,
    },
    {
      id: "dsa",
      label: "DSA Problems",
      value: `${solvedDSA}/${totalDSA}`,
      detail: solvedTodayLabel,
    },
    {
      id: "time",
      label: "Learning Time",
      value: formatHoursAndMinutes(totalLearningMinutes),
      detail: `${todayActivities.length} ${
        todayActivities.length === 1 ? "activity" : "activities"
      } today`,
    },
    {
      id: "streak",
      label: "Current Streak",
      value: `${streak} ${streak === 1 ? "day" : "days"}`,
      detail: streak > 0 ? "Active streak" : "Log today to start",
    },
  ];

  const overviewTabs = [
    {
      key: "activity",
      label: "Today's Activity",
      meta: todayActivities.length,
    },
    { key: "breakdown", label: "Activity Breakdown" },
    { key: "dsa", label: "DSA Overview" },
  ];

  return (
    <div className="dd-stack-4">
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your tasks, DSA practice, and study time."
        className="dd-page-header-compact"
      />

      <ErrorBanner message={error} onRetry={handleRetry} retrying={loading} />

      {loading ? (
        <div className="dd-panel">
          <div className="dd-loading">
            <span
              className="spinner-border spinner-border-sm"
              role="status"
              aria-hidden="true"
            />
            Loading dashboard...
          </div>
        </div>
      ) : (
        <>
          {/* 1. Four visible metric cards */}
          <div className="row g-3">
            {metricCards.map((card) => (
              <div key={card.id} className="col-6 col-lg-3">
                {card.id === "streak" ? (
                  <button
                    type="button"
                    className="dd-metric-card dd-metric-card-btn"
                    onClick={() => setIsHeatmapOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={isHeatmapOpen}
                  >
                    <div>
                      <div className="dd-metric-label">{card.label}</div>
                      <div className="dd-metric-value">{card.value}</div>
                    </div>
                    <div className="dd-metric-detail d-flex align-items-center justify-content-between gap-2 flex-wrap">
                      <span>{card.detail}</span>
                      <span className="dd-text-accent fw-medium">
                        View heatmap
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="dd-metric-card">
                    <div>
                      <div className="dd-metric-label">{card.label}</div>
                      <div className="dd-metric-value">{card.value}</div>
                    </div>
                    <div className="dd-metric-detail">{card.detail}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 2. Prominent Today's Focus section */}
          <Panel
            title="Today's Focus"
            subtitle="Pending tasks and unsolved questions to tackle next."
            flush
          >
            <div className="dd-focus-grid">
              {/* Pending Tasks */}
              <div className="dd-focus-col">
                <div className="dd-focus-subhead">
                  <span className="dd-focus-label">Pending Tasks</span>
                  {onNavigate && (
                    <button
                      type="button"
                      className="dd-inline-link"
                      onClick={() => onNavigate("tasks")}
                    >
                      Open Tasks
                    </button>
                  )}
                </div>

                {pendingTaskList.length === 0 ? (
                  <EmptyState
                    compact
                    title="No pending tasks"
                    description="All tasks are completed, or add a new task to plan what comes next."
                    actionLabel={onNavigate ? "Go to Tasks" : undefined}
                    onAction={
                      onNavigate ? () => onNavigate("tasks") : undefined
                    }
                  />
                ) : (
                  <>
                    {pendingTaskList.slice(0, 4).map((task) => {
                      const statusMeta = getTaskStatusMeta(task.status);
                      return (
                        <ListRow key={task.id}>
                          <div className="d-flex align-items-center justify-content-between gap-3">
                            <div className="min-w-0">
                              <div
                                className="fw-medium text-truncate"
                                title={task.title}
                              >
                                {task.title}
                              </div>
                              <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                                {(task.skill || task.category) && (
                                  <span className="dd-badge dd-badge-neutral">
                                    {task.skill || task.category}
                                  </span>
                                )}
                                {task.dailyTask && (
                                  <span className="dd-badge dd-badge-outline">
                                    Daily
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className={`${statusMeta.badgeClass} flex-shrink-0`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                        </ListRow>
                      );
                    })}
                    {pendingTaskList.length > 4 && (
                      <div className="dd-list-row dd-list-row-muted text-center py-2">
                        <span className="small dd-text-muted dd-mono">
                          +{pendingTaskList.length - 4} more tasks
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Unsolved DSA Questions */}
              <div className="dd-focus-col">
                <div className="dd-focus-subhead">
                  <span className="dd-focus-label">Unsolved DSA Questions</span>
                  {onNavigate && (
                    <button
                      type="button"
                      className="dd-inline-link"
                      onClick={() => onNavigate("dsa")}
                    >
                      Open DSA
                    </button>
                  )}
                </div>

                {unsolvedQuestions.length === 0 ? (
                  <EmptyState
                    compact
                    title={
                      totalDSA === 0
                        ? "No questions added yet"
                        : "All questions solved"
                    }
                    description={
                      totalDSA === 0
                        ? "Add a DSA question to start tracking what to practice next."
                        : "Add another question or revisit bookmarked problems in DSA."
                    }
                    actionLabel={onNavigate ? "Go to DSA" : undefined}
                    onAction={onNavigate ? () => onNavigate("dsa") : undefined}
                  />
                ) : (
                  <>
                    {unsolvedQuestions.slice(0, 4).map((q) => {
                      const statusMeta = getDSAStatusMeta(q.status);
                      return (
                        <ListRow key={q.id}>
                          <div className="d-flex align-items-center justify-content-between gap-3">
                            <div className="min-w-0">
                              <div
                                className="fw-medium text-truncate"
                                title={q.title}
                              >
                                {q.questionNumber != null && (
                                  <span className="dd-mono dd-text-muted me-2">
                                    #{q.questionNumber}
                                  </span>
                                )}
                                {q.title}
                              </div>
                              <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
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
                            <span
                              className={`${statusMeta.badgeClass} flex-shrink-0`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                        </ListRow>
                      );
                    })}
                    {unsolvedQuestions.length > 4 && (
                      <div className="dd-list-row dd-list-row-muted text-center py-2">
                        <span className="small dd-text-muted dd-mono">
                          +{unsolvedQuestions.length - 4} more unsolved
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </Panel>

          {/* 3. Tabbed Learning Overview */}
          <Panel
            title="Learning Overview"
            subtitle="Switch between today's sessions, time breakdown, and DSA progress."
            actions={
              onNavigate && overviewTab === "activity" ? (
                <button
                  type="button"
                  className="dd-inline-link"
                  onClick={() => onNavigate("activity")}
                >
                  Open Activity
                </button>
              ) : onNavigate && overviewTab === "dsa" ? (
                <button
                  type="button"
                  className="dd-inline-link"
                  onClick={() => onNavigate("dsa")}
                >
                  Open DSA
                </button>
              ) : overviewTab === "breakdown" ? (
                <span className="small dd-text-muted">
                  {todayActivities.length > 0 ? "Today" : "All time"}
                </span>
              ) : null
            }
            flush
          >
            <div className="px-3 pt-1">
              <div
                className="dd-tabs"
                role="tablist"
                aria-label="Learning overview sections"
              >
                {overviewTabs.map((tab) => {
                  const isActive = overviewTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`dd-tab ${isActive ? "is-active" : ""}`}
                      onClick={() => setOverviewTab(tab.key)}
                    >
                      {tab.label}
                      {tab.meta !== undefined && (
                        <span className="dd-mono small dd-text-muted ms-1">
                          {tab.meta}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {overviewTab === "activity" && (
              <div>
                {todayActivities.length === 0 ? (
                  <EmptyState
                    compact
                    title="No activities logged today"
                    description="Record a study or coding session to track time and streak."
                    actionLabel={onNavigate ? "Go to Activity" : undefined}
                    onAction={
                      onNavigate ? () => onNavigate("activity") : undefined
                    }
                  />
                ) : (
                  <>
                    {todayActivities.slice(0, 4).map((activity) => (
                      <ListRow key={activity.id}>
                        <div className="d-flex align-items-center justify-content-between gap-3">
                          <div className="min-w-0">
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <span className="dd-badge dd-badge-neutral">
                                {activity.type}
                              </span>
                              <span className="fw-medium text-truncate">
                                {activity.title}
                              </span>
                            </div>
                            {activity.topic && (
                              <div className="small dd-text-muted mt-1 text-truncate">
                                {activity.topic}
                              </div>
                            )}
                          </div>
                          <span className="dd-mono small dd-text-muted flex-shrink-0">
                            {formatHoursAndMinutes(
                              activity.duration ?? activity.durationMinutes
                            )}
                          </span>
                        </div>
                      </ListRow>
                    ))}
                    {todayActivities.length > 4 && (
                      <div className="dd-list-row dd-list-row-muted text-center py-2">
                        <span className="small dd-text-muted dd-mono">
                          +{todayActivities.length - 4} more activities
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {overviewTab === "breakdown" && (
              <div>
                {categorySummary.length === 0 ? (
                  <EmptyState
                    compact
                    title="No breakdown yet"
                    description="Log practice sessions to see where your time goes."
                    actionLabel={onNavigate ? "Go to Activity" : undefined}
                    onAction={
                      onNavigate ? () => onNavigate("activity") : undefined
                    }
                  />
                ) : (
                  <div className="dd-panel-body d-flex flex-column gap-3">
                    {categorySummary.slice(0, 4).map((c) => (
                      <div key={c.category}>
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="small fw-medium">{c.category}</span>
                          <span className="dd-mono small dd-text-muted">
                            {formatHoursAndMinutes(c.minutes)} ({c.pct}%)
                          </span>
                        </div>
                        <div className="dd-progress">
                          <div
                            className="dd-progress-fill"
                            role="progressbar"
                            style={{ width: `${c.pct}%` }}
                            aria-label={`${c.category} share`}
                            aria-valuenow={c.pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {overviewTab === "dsa" && (
              <div>
                {totalDSA === 0 ? (
                  <EmptyState
                    compact
                    title="No DSA data yet"
                    description="Add questions in the DSA section to track overall and difficulty progress."
                    actionLabel={onNavigate ? "Go to DSA" : undefined}
                    onAction={onNavigate ? () => onNavigate("dsa") : undefined}
                  />
                ) : (
                  <div className="dd-panel-body dd-stack-4">
                    <div>
                      <div className="d-flex justify-content-between align-items-center small dd-text-muted mb-1">
                        <span>Overall progress ({dsaCompletionPct}%)</span>
                        <span className="dd-mono">
                          {solvedDSA} / {totalDSA} Questions
                        </span>
                      </div>
                      <div className="dd-progress">
                        <div
                          className="dd-progress-fill"
                          role="progressbar"
                          style={{ width: `${dsaCompletionPct}%` }}
                          aria-label="Overall DSA progress"
                          aria-valuenow={dsaCompletionPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        />
                      </div>
                    </div>

                    <div className="row g-3">
                      {dsaDifficulty.map((d) => {
                        const pct =
                          d.total > 0
                            ? Math.round((d.solved / d.total) * 100)
                            : 0;
                        return (
                          <div key={d.key} className="col-12 col-sm-4">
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
                                aria-label={`${d.label} DSA progress`}
                                aria-valuenow={pct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pt-3 border-top small dd-text-muted">
                      <span className="dd-mono">
                        {bookmarkedDSA} bookmarked
                      </span>
                      <span
                        className={`dd-mono ${
                          hasDSACompletedAt ? "dd-text-accent fw-medium" : ""
                        }`}
                        title={
                          !hasDSACompletedAt && solvedDSA > 0
                            ? "DSAResponse does not yet include completedAt"
                            : undefined
                        }
                      >
                        Solved today: {solvedTodayValue}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Panel>

          <ActivityHeatmapModal
            isOpen={isHeatmapOpen}
            onClose={() => setIsHeatmapOpen(false)}
            activities={activities}
          />
        </>
      )}
    </div>
  );
};

export default Dashboard;
