import { useEffect, useState } from "react";
import { createActivity, createTask } from "../api/api";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Dashboard from "../pages/dashboard/Dashboard";
import Tasks from "../pages/tasks/Tasks";
import DSA from "../pages/dsa/DSA";
import Activity from "../pages/activity/Activity";
import BrainDump from "../pages/braindump/BrainDump";
import TaskModal from "../pages/tasks/TaskModal";
import AddQuestionModal from "../pages/dsa/AddQuestionModal";
import ActivityForm from "../pages/activity/ActivityForm";

const TASK_CATEGORIES = ["DSA", "React", "Java", "Project", "Other"];

const Layout = () => {
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState(null); // null | "task" | "dsa" | "activity"
  const [activitySubmitting, setActivitySubmitting] = useState(false);
  const [refreshCounters, setRefreshCounters] = useState({
    tasks: 0,
    dsa: 0,
    activity: 0,
  });

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleSelectPage = (pageKey) => {
    setActivePage(pageKey);
    setMobileMenuOpen(false);
  };

  const handleQuickAddTaskCreated = async (taskPayload) => {
    await createTask(taskPayload);
    setRefreshCounters((prev) => ({ ...prev, tasks: prev.tasks + 1 }));
  };

  const handleQuickAddDSASaved = () => {
    setRefreshCounters((prev) => ({ ...prev, dsa: prev.dsa + 1 }));
  };

  const handleQuickAddActivity = async (payload) => {
    try {
      setActivitySubmitting(true);
      await createActivity(payload);
      setRefreshCounters((prev) => ({ ...prev, activity: prev.activity + 1 }));
    } finally {
      setActivitySubmitting(false);
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case "tasks":
        return <Tasks refreshTrigger={refreshCounters.tasks} />;
      case "dsa":
        return <DSA externalRefreshTrigger={refreshCounters.dsa} />;
      case "activity":
        return <Activity refreshTrigger={refreshCounters.activity} />;
      case "brain-dump":
        return <BrainDump />;
      case "dashboard":
      default:
        return (
          <Dashboard
            onNavigate={handleSelectPage}
            refreshTrigger={
              refreshCounters.tasks +
              refreshCounters.dsa +
              refreshCounters.activity
            }
          />
        );
    }
  };

  return (
    <div className="dd-shell">
      <Navbar
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        mobileMenuOpen={mobileMenuOpen}
        onQuickAdd={setQuickAddType}
      />

      <div className="dd-shell-body">
        <aside className="dd-sidebar d-none d-md-block">
          <div className="dd-sidebar-sticky">
            <Sidebar
              activePage={activePage}
              onSelectPage={handleSelectPage}
            />
          </div>
        </aside>

        {mobileMenuOpen && (
          <>
            <div
              className="dd-mobile-backdrop d-md-none"
              role="presentation"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              id="mobile-nav-drawer"
              className="dd-mobile-drawer d-md-none"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <div className="d-flex align-items-center justify-content-between mb-3 px-2">
                <span className="dd-brand">
                  <span className="dd-brand-mark" aria-hidden="true" />
                  DevDay
                </span>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                />
              </div>
              <Sidebar
                activePage={activePage}
                onSelectPage={handleSelectPage}
              />
            </div>
          </>
        )}

        <main className="dd-main">
          <div className="dd-main-inner">{renderPage()}</div>
        </main>
      </div>

      {/* Reused Quick Add Modals */}
      <TaskModal
        isOpen={quickAddType === "task"}
        onClose={() => setQuickAddType(null)}
        onTaskCreated={handleQuickAddTaskCreated}
        categories={TASK_CATEGORIES}
      />

      <AddQuestionModal
        isOpen={quickAddType === "dsa"}
        onClose={() => setQuickAddType(null)}
        onSave={handleQuickAddDSASaved}
      />

      <ActivityForm
        isOpen={quickAddType === "activity"}
        onClose={() => setQuickAddType(null)}
        onAddActivity={handleQuickAddActivity}
        submitting={activitySubmitting}
      />
    </div>
  );
};

export default Layout;
