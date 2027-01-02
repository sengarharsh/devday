import { useState, useEffect, useCallback } from "react";
import DSADashboard from "./DSADashboard";
import AllQuestions from "./AllQuestions";
import DSACoach from "./DSACoach";
import SolvedQuestions from "./SolvedQuestions";
import BookmarkedQuestions from "./BookmarkedQuestions";
import AddQuestionModal from "./AddQuestionModal";
import PageHeader from "../../components/ui/PageHeader";
import { getAllDSAQuestions } from "../../api/api";

const tabs = [
  { key: "dashboard", label: "DSA Dashboard" },
  { key: "questions", label: "Question List" },
  { key: "coach", label: "DSA Coach" },
  { key: "solved", label: "Solved Questions" },
  { key: "bookmarked", label: "Bookmarked Questions" },
];

const DSA = ({ externalRefreshTrigger = 0 }) => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedQuestionForCoach, setSelectedQuestionForCoach] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchQuestions = async () => {
      try {
        const data = await getAllDSAQuestions();
        if (cancelled) return;
        setQuestions(data || []);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load DSA questions from server."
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
  }, [activeTab, refreshKey, externalRefreshTrigger, retryCount]);

  const handleRetryDashboard = () => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleSave = (newQuestion) => {
    setQuestions((prev) => [newQuestion, ...prev]);
    setRefreshKey((prev) => prev + 1);
  };

  const handleSelectQuestionForCoach = (question) => {
    setSelectedQuestionForCoach(question);
    setActiveTab("coach");
  };

  const handleClearSelectedQuestion = () => {
    setSelectedQuestionForCoach(null);
  };

  const handleTriggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const renderTab = () => {
    switch (activeTab) {
      case "questions":
        return (
          <AllQuestions
            onQuestionsChange={setQuestions}
            refreshTrigger={refreshKey + externalRefreshTrigger}
            onSelectQuestionForCoach={handleSelectQuestionForCoach}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        );
      case "coach":
        return (
          <DSACoach
            selectedQuestion={selectedQuestionForCoach}
            onClearSelectedQuestion={handleClearSelectedQuestion}
          />
        );
      case "solved":
        return (
          <SolvedQuestions
            onSelectQuestionForCoach={handleSelectQuestionForCoach}
            onQuestionsChange={handleTriggerRefresh}
            onSwitchTab={setActiveTab}
            refreshTrigger={refreshKey + externalRefreshTrigger}
          />
        );
      case "bookmarked":
        return (
          <BookmarkedQuestions
            onSelectQuestionForCoach={handleSelectQuestionForCoach}
            onQuestionsChange={handleTriggerRefresh}
            onSwitchTab={setActiveTab}
            refreshTrigger={refreshKey + externalRefreshTrigger}
          />
        );
      case "dashboard":
      default:
        return (
          <DSADashboard
            questions={questions}
            loading={loading}
            error={error}
            onRetry={handleRetryDashboard}
            onSelectQuestionForCoach={handleSelectQuestionForCoach}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        );
    }
  };

  return (
    <div className="dd-stack-4">
      <PageHeader
        title="DSA"
        subtitle="Manage your problem list, progress, and saved questions."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setIsAddModalOpen(true)}
          >
            Add question
          </button>
        }
      />

      <div className="dd-tabs" role="tablist" aria-label="DSA sections">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`dd-tab ${isActive ? "is-active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div>{renderTab()}</div>

      <AddQuestionModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
};

export default DSA;
