import { useId } from "react";

const QuestionFilterBar = ({
  searchQuery,
  onSearchChange,
  filterTopic,
  onTopicChange,
  uniqueTopics = [],
  filterDifficulty,
  onDifficultyChange,
  filterStatus,
  onStatusChange,
  statusOptions = [],
  hasActiveFilters,
  onResetFilters,
  searchPlaceholder = "Search title, topic, or #...",
}) => {
  const baseId = useId();

  return (
    <div
      className="px-4 py-3 border-bottom"
      style={{ backgroundColor: "var(--dd-bg)" }}
    >
      <div className="row g-2 align-items-end">
        <div className="col-12 col-lg-4">
          <label htmlFor={`${baseId}-search`} className="dd-sr-only">
            Search questions
          </label>
          <input
            id={`${baseId}-search`}
            type="search"
            className="form-control form-control-sm"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="col-6 col-sm-3 col-lg-2">
          <label htmlFor={`${baseId}-topic`} className="dd-sr-only">
            Filter by topic
          </label>
          <select
            id={`${baseId}-topic`}
            className="form-select form-select-sm"
            value={filterTopic}
            onChange={(e) => onTopicChange(e.target.value)}
          >
            <option value="all">All topics</option>
            {uniqueTopics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-sm-3 col-lg-2">
          <label htmlFor={`${baseId}-difficulty`} className="dd-sr-only">
            Filter by difficulty
          </label>
          <select
            id={`${baseId}-difficulty`}
            className="form-select form-select-sm"
            value={filterDifficulty}
            onChange={(e) => onDifficultyChange(e.target.value)}
          >
            <option value="all">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="col-6 col-sm-3 col-lg-2">
          <label htmlFor={`${baseId}-status`} className="dd-sr-only">
            Filter by status
          </label>
          <select
            id={`${baseId}-status`}
            className="form-select form-select-sm"
            value={filterStatus}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-sm-3 col-lg-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm w-100"
            onClick={onResetFilters}
            disabled={!hasActiveFilters}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionFilterBar;
