export const TASK_STATUS = {
  PENDING: "PENDING",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
};

export const TASK_STATUS_OPTIONS = [
  { value: TASK_STATUS.PENDING, label: "Pending", badgeClass: "dd-badge dd-badge-neutral" },
  { value: TASK_STATUS.IN_PROGRESS, label: "In Progress", badgeClass: "dd-badge dd-badge-notice" },
  { value: TASK_STATUS.COMPLETED, label: "Completed", badgeClass: "dd-badge dd-badge-accent" },
];

export const getTaskStatusMeta = (status) => {
  return (
    TASK_STATUS_OPTIONS.find((option) => option.value === status) ||
    TASK_STATUS_OPTIONS[0]
  );
};

export const DSA_STATUS = {
  NEW: "NEW",
  IN_PROGRESS: "IN_PROGRESS",
  SOLVED_WITH_HINT: "SOLVED_WITH_HINT",
  SOLVED: "SOLVED",
};

export const DSA_STATUS_OPTIONS = [
  {
    value: DSA_STATUS.NEW,
    label: "New",
    badgeClass: "dd-badge dd-badge-neutral",
  },
  {
    value: DSA_STATUS.IN_PROGRESS,
    label: "In Progress",
    badgeClass: "dd-badge dd-badge-outline",
  },
  {
    value: DSA_STATUS.SOLVED_WITH_HINT,
    label: "Solved with Hint",
    badgeClass: "dd-badge dd-badge-notice",
  },
  {
    value: DSA_STATUS.SOLVED,
    label: "Solved",
    badgeClass: "dd-badge dd-badge-accent",
  },
];

export const getDSAStatusMeta = (status) => {
  return (
    DSA_STATUS_OPTIONS.find((option) => option.value === status) ||
    DSA_STATUS_OPTIONS[0]
  );
};

export const isDSASolvedStatus = (status) => {
  return status === DSA_STATUS.SOLVED || status === DSA_STATUS.SOLVED_WITH_HINT;
};

export const getDifficultyBadgeClass = (difficulty) => {
  const key = difficulty?.toLowerCase();
  if (key === "easy") return "dd-badge dd-badge-accent";
  if (key === "medium") return "dd-badge dd-badge-notice";
  if (key === "hard") return "dd-badge dd-badge-danger";
  return "dd-badge dd-badge-neutral";
};

export const formatDifficultyLabel = (difficulty) => {
  if (!difficulty) return "";
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1).toLowerCase();
};
