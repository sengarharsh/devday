import { useState, useEffect, useMemo, useRef } from "react";
import { getAllTasks, createTask, updateTask, deleteTask } from "../../api/api";
import { TASK_STATUS, TASK_STATUS_OPTIONS } from "../../utils/statusHelpers";
import PageHeader from "../../components/ui/PageHeader";
import Panel from "../../components/ui/Panel";
import EmptyState from "../../components/ui/EmptyState";
import ErrorBanner from "../../components/ui/ErrorBanner";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import KanbanBoard from "../../components/ui/KanbanBoard";
import TaskModal from "./TaskModal";
import TaskSummaryCards from "./TaskSummaryCards";
import TaskItem from "./TaskItem";

const CATEGORIES = ["DSA", "React", "Java", "Project", "Other"];
const TASK_BOARD_COLUMNS = [
  { key: TASK_STATUS.PENDING, label: "To do", emptyMessage: "No tasks to do" },
  {
    key: TASK_STATUS.IN_PROGRESS,
    label: "In progress",
    emptyMessage: "No tasks in progress",
  },
  {
    key: TASK_STATUS.COMPLETED,
    label: "Done",
    emptyMessage: "No completed tasks",
  },
];

const formatCompletedTime = (dateString) => {
  const d = parseLocalDate(dateString);
  if (!d) return null;
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseLocalDate = (dateString) => {
  if (!dateString) return null;
  if (dateString instanceof Date) {
    return isNaN(dateString.getTime()) ? null : dateString;
  }
  if (typeof dateString === "string") {
    const match = DATE_ONLY_PATTERN.exec(dateString.trim());
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(year, month - 1, day);
      if (
        parsed.getFullYear() === year &&
        parsed.getMonth() === month - 1 &&
        parsed.getDate() === day
      ) {
        return parsed;
      }
      return null;
    }
  }
  const d = new Date(dateString);
  return isNaN(d.getTime()) ? null : d;
};

const isToday = (dateString) => {
  const d = parseLocalDate(dateString);
  if (!d) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const getDaysAgo = (dateString) => {
  const d = parseLocalDate(dateString);
  if (!d) return null;
  const now = new Date();
  const todayUtcDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const taskUtcDay = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((todayUtcDay - taskUtcDay) / 86400000);
};

const formatLocalDateKey = (dateString) => {
  const d = parseLocalDate(dateString);
  if (!d) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getLocalDateKey = (dateString) => {
  const d = parseLocalDate(dateString);
  if (!d) return "Completed (No Date)";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const Tasks = ({ refreshTrigger = 0 }) => {
  const [tasks, setTasks] = useState([]);
  const [displayMode, setDisplayMode] = useState("board"); // "board" | "list"
  const [currentView, setCurrentView] = useState("active");
  const [activeStatusFilter, setActiveStatusFilter] = useState("all"); // "all" | "PENDING" | "IN_PROGRESS"
  const [activeDateFilter, setActiveDateFilter] = useState("all"); // "all" | "today" | "yesterday" | "3d" | "7d" | "15d" | "30d" | "custom"
  const [activeCustomDate, setActiveCustomDate] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingIds, setProcessingIds] = useState(() => new Set());
  const processingIdsRef = useRef(new Set());
  const [retryCount, setRetryCount] = useState(0);

  const markProcessing = (id, active) => {
    if (active) {
      processingIdsRef.current.add(id);
    } else {
      processingIdsRef.current.delete(id);
    }
    setProcessingIds(new Set(processingIdsRef.current));
  };

  useEffect(() => {
    let cancelled = false;

    const fetchTasks = async () => {
      try {
        const data = await getAllTasks();
        if (cancelled) return;
        setTasks(data || []);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load tasks from server."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchTasks();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger, retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleTaskCreated = async (taskPayload) => {
    const created = await createTask(taskPayload);
    setTasks((prevTasks) => [created, ...prevTasks]);
  };

  const handleStatusChange = async (task, nextStatus) => {
    if (!task || !nextStatus) return;
    const currentStatus = task.status || TASK_STATUS.PENDING;
    if (currentStatus === nextStatus || processingIdsRef.current.has(task.id)) {
      return;
    }

    const previousTask = task;

    try {
      markProcessing(task.id, true);
      setError(null);
      setTasks((prevTasks) =>
        prevTasks.map((t) =>
          t.id === task.id ? { ...t, status: nextStatus } : t
        )
      );
      const updatedData = {
        title: task.title,
        skill: task.skill,
        dailyTask: Boolean(task.dailyTask),
        status: nextStatus,
      };
      const updated = await updateTask(task.id, updatedData);
      setTasks((prevTasks) =>
        prevTasks.map((t) => (t.id === task.id ? updated : t))
      );
    } catch (err) {
      setTasks((prevTasks) =>
        prevTasks.map((t) => (t.id === task.id ? previousTask : t))
      );
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update task status. Reverted change."
      );
    } finally {
      markProcessing(task.id, false);
    }
  };

  const handleMoveBoardTask = (taskId, nextStatus) => {
    const task = tasks.find((t) => String(t.id) === String(taskId));
    if (!task) return;
    handleStatusChange(task, nextStatus);
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete || processingIdsRef.current.has(taskToDelete.id)) return;
    const id = taskToDelete.id;
    try {
      markProcessing(id, true);
      setError(null);
      await deleteTask(id);
      setTasks((prevTasks) => prevTasks.filter((t) => t.id !== id));
      setTaskToDelete(null);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Failed to delete task."
      );
      setTaskToDelete(null);
    } finally {
      markProcessing(id, false);
    }
  };

  // Mutually exclusive tab classification based strictly on status and completedAt
  const activeTasks = useMemo(() => {
    return tasks.filter((t) => t.status !== TASK_STATUS.COMPLETED);
  }, [tasks]);

  const completedTodayTasks = useMemo(() => {
    return tasks.filter(
      (t) => t.status === TASK_STATUS.COMPLETED && isToday(t.completedAt)
    );
  }, [tasks]);

  // Completed tasks whose completedAt is before today (or missing/invalid, so none are lost)
  const historyTasks = useMemo(() => {
    return tasks.filter(
      (t) => t.status === TASK_STATUS.COMPLETED && !isToday(t.completedAt)
    );
  }, [tasks]);

  const matchesDateFilter = useMemo(() => {
    return (task) => {
      const daysAgo = getDaysAgo(task.createdAt);
      const taskDateKey = formatLocalDateKey(task.createdAt);
      return (
        activeDateFilter === "all" ||
        (activeDateFilter === "today" && daysAgo === 0) ||
        (activeDateFilter === "yesterday" && daysAgo === 1) ||
        (activeDateFilter === "3d" &&
          daysAgo !== null &&
          daysAgo >= 0 &&
          daysAgo < 3) ||
        (activeDateFilter === "7d" &&
          daysAgo !== null &&
          daysAgo >= 0 &&
          daysAgo < 7) ||
        (activeDateFilter === "15d" &&
          daysAgo !== null &&
          daysAgo >= 0 &&
          daysAgo < 15) ||
        (activeDateFilter === "30d" &&
          daysAgo !== null &&
          daysAgo >= 0 &&
          daysAgo < 30) ||
        (activeDateFilter === "custom" &&
          (!activeCustomDate || taskDateKey === activeCustomDate))
      );
    };
  }, [activeDateFilter, activeCustomDate]);

  const filteredActiveTasks = useMemo(() => {
    return activeTasks.filter((task) => {
      const taskStatus = task.status || TASK_STATUS.PENDING;
      const matchesStatus =
        activeStatusFilter === "all" || taskStatus === activeStatusFilter;
      return matchesStatus && matchesDateFilter(task);
    });
  }, [activeTasks, activeStatusFilter, matchesDateFilter]);

  const boardTasks = useMemo(() => {
    return tasks.filter((task) => matchesDateFilter(task));
  }, [tasks, matchesDateFilter]);

  const boardColumns = useMemo(() => {
    return TASK_BOARD_COLUMNS.map((col) => ({
      ...col,
      items: boardTasks.filter(
        (task) => (task.status || TASK_STATUS.PENDING) === col.key
      ),
    }));
  }, [boardTasks]);

  const hasActiveFilters =
    (displayMode === "list" && activeStatusFilter !== "all") ||
    activeDateFilter !== "all" ||
    activeCustomDate !== "";

  const handleDateFilterChange = (nextValue) => {
    setActiveDateFilter(nextValue);
    if (nextValue !== "custom") {
      setActiveCustomDate("");
    }
  };

  const handleResetActiveFilters = () => {
    setActiveStatusFilter("all");
    setActiveDateFilter("all");
    setActiveCustomDate("");
  };

  // Group history by completedAt date (newest first; missing/invalid dates last)
  const groupedHistory = useMemo(() => {
    const sorted = [...historyTasks].sort((a, b) => {
      const dateA = parseLocalDate(a.completedAt);
      const dateB = parseLocalDate(b.completedAt);
      if (!dateA && !dateB) return 0;
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dateB.getTime() - dateA.getTime();
    });

    const map = new Map();
    sorted.forEach((task) => {
      const key = getLocalDateKey(task.completedAt);
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key).push(task);
    });
    return Array.from(map.entries());
  }, [historyTasks]);

  const dailyTasksTotal = useMemo(() => {
    return tasks.filter((t) => t.dailyTask || t.isDaily).length;
  }, [tasks]);

  const dailyTasksCompleted = useMemo(() => {
    return tasks.filter(
      (t) => (t.dailyTask || t.isDaily) && t.status === TASK_STATUS.COMPLETED
    ).length;
  }, [tasks]);

  const tabs = [
    { key: "active", label: "Active", count: activeTasks.length },
    {
      key: "completed_today",
      label: "Completed Today",
      count: completedTodayTasks.length,
    },
    { key: "history", label: "History", count: historyTasks.length },
  ];

  return (
    <div className="dd-stack-5">
      <PageHeader
        title="Tasks"
        subtitle="Manage daily and ongoing development tasks."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            Add task
          </button>
        }
      />

      <TaskSummaryCards
        activeCount={activeTasks.length}
        completedTodayCount={completedTodayTasks.length}
        dailyTasksTotal={dailyTasksTotal}
        dailyTasksCompleted={dailyTasksCompleted}
      />

      <ErrorBanner message={error} onRetry={handleRetry} retrying={loading} />

      <Panel flush>
        <div
          className="px-3 pt-1 d-flex align-items-center justify-content-between gap-2 flex-wrap border-bottom"
          style={{ borderColor: "var(--dd-divider)" }}
        >
          {displayMode === "list" ? (
            <div
              className="dd-tabs border-bottom-0"
              style={{ boxShadow: "none" }}
              role="tablist"
              aria-label="Task views"
            >
              {tabs.map((tab) => {
                const isActive = currentView === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`dd-tab ${isActive ? "is-active" : ""}`}
                    onClick={() => setCurrentView(tab.key)}
                  >
                    {tab.label}{" "}
                    <span className="dd-mono small dd-text-muted ms-1">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-2 px-1">
              <span className="small fw-semibold">Task Board</span>
              <span className="dd-mono small dd-text-muted ms-2">
                {boardTasks.length} of {tasks.length}
              </span>
            </div>
          )}

          <div
            className="dd-view-switch my-2"
            role="group"
            aria-label="Task view mode"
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
        </div>

        {/* Filters: Status (Active list only) + Created date (Active list & Board) */}
        {!loading &&
          ((displayMode === "list" &&
            currentView === "active" &&
            activeTasks.length > 0) ||
            (displayMode === "board" && tasks.length > 0)) && (
            <div
              className="px-4 py-3 border-bottom"
              style={{ backgroundColor: "var(--dd-bg)" }}
            >
              <div className="row g-2 align-items-end">
                {displayMode === "list" && (
                  <div className="col-6 col-sm-4 col-lg-2">
                    <label
                      htmlFor="activeTaskStatusFilter"
                      className="form-label"
                    >
                      Status
                    </label>
                    <select
                      id="activeTaskStatusFilter"
                      className="form-select form-select-sm"
                      value={activeStatusFilter}
                      onChange={(e) => setActiveStatusFilter(e.target.value)}
                    >
                      <option value="all">All</option>
                      <option value={TASK_STATUS.PENDING}>Pending</option>
                      <option value={TASK_STATUS.IN_PROGRESS}>
                        In Progress
                      </option>
                    </select>
                  </div>
                )}

                <div className="col-6 col-sm-4 col-lg-3">
                  <label htmlFor="activeTaskDateFilter" className="form-label">
                    Created date
                  </label>
                  <select
                    id="activeTaskDateFilter"
                    className="form-select form-select-sm"
                    value={activeDateFilter}
                    onChange={(e) => handleDateFilterChange(e.target.value)}
                  >
                    <option value="all">All dates</option>
                    <option value="today">Today</option>
                    <option value="yesterday">Yesterday</option>
                    <option value="3d">Last 3 days</option>
                    <option value="7d">Last 7 days</option>
                    <option value="15d">Last 15 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="custom">Custom date</option>
                  </select>
                </div>

                {activeDateFilter === "custom" && (
                  <div className="col-6 col-sm-4 col-lg-3">
                    <label
                      htmlFor="activeTaskCustomDate"
                      className="form-label"
                    >
                      Date
                    </label>
                    <input
                      id="activeTaskCustomDate"
                      type="date"
                      className="form-control form-control-sm dd-mono"
                      value={activeCustomDate}
                      onChange={(e) => setActiveCustomDate(e.target.value)}
                    />
                  </div>
                )}

                <div className="col-6 col-sm-3 col-lg-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm w-100"
                    onClick={handleResetActiveFilters}
                    disabled={!hasActiveFilters}
                  >
                    Reset
                  </button>
                </div>

                {hasActiveFilters && (
                  <div className="col-6 col-sm-auto ms-sm-auto text-end">
                    <span className="dd-mono small dd-text-muted">
                      {displayMode === "list"
                        ? `${filteredActiveTasks.length} of ${activeTasks.length} shown`
                        : `${boardTasks.length} of ${tasks.length} shown`}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

        {loading ? (
          <div className="dd-loading">
            <span
              className="spinner-border spinner-border-sm"
              role="status"
              aria-hidden="true"
            />
            Loading tasks...
          </div>
        ) : displayMode === "board" ? (
          tasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description="Add a task to start organizing work across To do, In progress, and Done."
              actionLabel="Add task"
              actionVariant="primary"
              onAction={() => setIsModalOpen(true)}
            />
          ) : (
            <KanbanBoard
              columns={boardColumns}
              getItemId={(task) => task.id}
              isItemBusy={(task) => processingIds.has(task.id)}
              onMoveItem={handleMoveBoardTask}
              ariaLabel="Tasks Kanban board"
              columnMinWidth="240px"
              renderCard={(task, { isBusy }) => {
                const isDaily = task.dailyTask || task.isDaily;
                const skillLabel = task.skill || task.category || "General";
                const statusValue = task.status || TASK_STATUS.PENDING;
                const isCompleted = statusValue === TASK_STATUS.COMPLETED;
                const completedTime = isCompleted
                  ? formatCompletedTime(task.completedAt)
                  : null;

                return (
                  <div className="d-flex flex-column gap-2">
                    <div
                      className={`small ${
                        isCompleted ? "dd-text-muted" : "fw-medium"
                      }`}
                      style={{ lineHeight: 1.4 }}
                    >
                      {task.title}
                    </div>

                    <div className="d-flex align-items-center gap-1 flex-wrap">
                      <span className="dd-badge dd-badge-neutral">
                        {skillLabel}
                      </span>
                      {isDaily && (
                        <span className="dd-badge dd-badge-outline">Daily</span>
                      )}
                      {completedTime && (
                        <span className="dd-mono small dd-text-muted">
                          {completedTime}
                        </span>
                      )}
                    </div>

                    <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                      <label
                        htmlFor={`board-task-status-${task.id}`}
                        className="dd-sr-only"
                      >
                        Status for {task.title}
                      </label>
                      <select
                        id={`board-task-status-${task.id}`}
                        className="form-select form-select-sm"
                        style={{ maxWidth: "136px" }}
                        value={statusValue}
                        onChange={(e) =>
                          handleStatusChange(task, e.target.value)
                        }
                        disabled={isBusy}
                      >
                        {TASK_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => setTaskToDelete(task)}
                        disabled={isBusy}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              }}
            />
          )
        ) : currentView === "active" ? (
          activeTasks.length === 0 ? (
            <EmptyState
              title="No active tasks"
              description="Add a task to plan what you want to finish."
              actionLabel="Add task"
              actionVariant="primary"
              onAction={() => setIsModalOpen(true)}
            />
          ) : filteredActiveTasks.length === 0 ? (
            <EmptyState
              title="No matching active tasks"
              description="Try adjusting or resetting the status and created date filters."
              actionLabel="Reset filters"
              onAction={handleResetActiveFilters}
            />
          ) : (
            <div>
              {filteredActiveTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onStatusChange={handleStatusChange}
                  onRequestDelete={setTaskToDelete}
                  isProcessing={processingIds.has(task.id)}
                />
              ))}
            </div>
          )
        ) : currentView === "completed_today" ? (
          completedTodayTasks.length === 0 ? (
            <EmptyState
              title="No tasks completed today"
              description={
                activeTasks.length > 0
                  ? "Mark an active task as Completed to see it here."
                  : "Add a task first, then mark it Completed when finished."
              }
              actionLabel={
                activeTasks.length > 0 ? "View active tasks" : "Add task"
              }
              onAction={() =>
                activeTasks.length > 0
                  ? setCurrentView("active")
                  : setIsModalOpen(true)
              }
            />
          ) : (
            <div>
              {completedTodayTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onStatusChange={handleStatusChange}
                  onRequestDelete={setTaskToDelete}
                  isProcessing={processingIds.has(task.id)}
                />
              ))}
            </div>
          )
        ) : groupedHistory.length === 0 ? (
          <EmptyState
            title="No completed history yet"
            description="Tasks completed on earlier days will appear here grouped by completion date."
            actionLabel="View active tasks"
            onAction={() => setCurrentView("active")}
          />
        ) : (
          <div>
            {groupedHistory.map(([dateLabel, items]) => (
              <div key={dateLabel}>
                <div className="dd-group-header">{dateLabel}</div>
                {items.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onStatusChange={handleStatusChange}
                    onRequestDelete={setTaskToDelete}
                    isProcessing={processingIds.has(task.id)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onTaskCreated={handleTaskCreated}
        categories={CATEGORIES}
      />

      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        title="Delete task"
        message={
          taskToDelete
            ? `Delete "${taskToDelete.title}"? This action cannot be undone.`
            : ""
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!taskToDelete || !processingIds.has(taskToDelete.id)) {
            setTaskToDelete(null);
          }
        }}
        loading={Boolean(taskToDelete && processingIds.has(taskToDelete.id))}
      />
    </div>
  );
};

export default Tasks;
