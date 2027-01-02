import { useState, useEffect, useMemo } from "react";
import {
  getAllActivities,
  createActivity,
  deleteActivity,
} from "../../api/api";
import PageHeader from "../../components/ui/PageHeader";
import Panel from "../../components/ui/Panel";
import EmptyState from "../../components/ui/EmptyState";
import ErrorBanner from "../../components/ui/ErrorBanner";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ActivityForm from "./ActivityForm";
import ActivityTable from "./ActivityTable";
import ActivitySummary from "./ActivitySummary";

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

const formatDateGroup = (dateString, fallback = "Prior Activities") => {
  const d = dateString ? new Date(dateString) : null;
  if (!d || isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const Activity = ({ refreshTrigger = 0 }) => {
  const [activities, setActivities] = useState([]);
  const [viewMode, setViewMode] = useState("today");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchActivities = async () => {
      try {
        const data = await getAllActivities();
        if (cancelled) return;
        setActivities(data || []);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load activities from server."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchActivities();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger, retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleAddActivity = async (payload) => {
    try {
      setSubmitting(true);
      setError(null);
      const savedActivity = await createActivity(payload);
      setActivities((prev) => [savedActivity, ...prev]);
      setViewMode("today");
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to save activity.";
      setError(msg);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activityToDelete) return;
    const id = activityToDelete.id;
    try {
      setProcessingId(id);
      setError(null);
      await deleteActivity(id);
      setActivities((prev) => prev.filter((a) => a.id !== id));
      setActivityToDelete(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete activity."
      );
      setActivityToDelete(null);
    } finally {
      setProcessingId(null);
    }
  };

  const todayActivities = useMemo(() => {
    return activities
      .filter((a) => isToday(a.createdAt))
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [activities]);

  const groupedTodayActivities = useMemo(() => {
    if (todayActivities.length === 0) return [];
    const label = `Today — ${formatDateGroup(
      todayActivities[0].createdAt || new Date().toISOString(),
      "Today"
    )}`;
    return [[label, todayActivities]];
  }, [todayActivities]);

  const groupedPastActivities = useMemo(() => {
    const past = activities.filter((a) => !isToday(a.createdAt));
    const sorted = [...past].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });

    const map = new Map();
    sorted.forEach((act) => {
      const dateKey = formatDateGroup(act.createdAt);
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey).push(act);
    });

    return Array.from(map.entries());
  }, [activities]);

  const pastCount = useMemo(() => {
    return activities.filter((a) => !isToday(a.createdAt)).length;
  }, [activities]);

  const tabs = [
    { key: "today", label: "Today", count: todayActivities.length },
    { key: "past", label: "Past", count: pastCount },
  ];

  return (
    <div className="dd-stack-5">
      <PageHeader
        title="Activity"
        subtitle="Timeline of your daily learning and practice sessions."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            Add activity
          </button>
        }
      />

      <ActivitySummary activities={todayActivities} />

      <ErrorBanner message={error} onRetry={handleRetry} retrying={loading} />

      <Panel flush>
        <div className="px-3 pt-1">
          <div className="dd-tabs" role="tablist" aria-label="Activity views">
            {tabs.map((tab) => {
              const isActive = viewMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`dd-tab ${isActive ? "is-active" : ""}`}
                  onClick={() => setViewMode(tab.key)}
                >
                  {tab.label}{" "}
                  <span className="dd-mono small dd-text-muted ms-1">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="dd-loading">
            <span
              className="spinner-border spinner-border-sm"
              role="status"
              aria-hidden="true"
            />
            Loading activities...
          </div>
        ) : viewMode === "today" ? (
          todayActivities.length === 0 ? (
            <EmptyState
              title="No activities logged today"
              description="Log a study or practice session to track your time and streak."
              actionLabel="Add activity"
              actionVariant="primary"
              onAction={() => setIsModalOpen(true)}
            />
          ) : (
            <ActivityTable
              groups={groupedTodayActivities}
              onRequestDelete={setActivityToDelete}
              processingId={processingId}
            />
          )
        ) : groupedPastActivities.length === 0 ? (
          <EmptyState
            title="No past activities logged"
            description="Activities logged on earlier days will appear here grouped by date."
            actionLabel="View today"
            onAction={() => setViewMode("today")}
          />
        ) : (
          <ActivityTable
            groups={groupedPastActivities}
            onRequestDelete={setActivityToDelete}
            processingId={processingId}
          />
        )}
      </Panel>

      <ActivityForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddActivity={handleAddActivity}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(activityToDelete)}
        title="Delete activity"
        message={
          activityToDelete
            ? `Delete "${activityToDelete.title}"? This action cannot be undone.`
            : ""
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (processingId === null) setActivityToDelete(null);
        }}
        loading={Boolean(
          activityToDelete && processingId === activityToDelete.id
        )}
      />
    </div>
  );
};

export default Activity;
