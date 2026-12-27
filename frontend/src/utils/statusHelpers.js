export const TASK_STATUS = {
  PENDING: "PENDING",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
};

export const TASK_STATUS_OPTIONS = [
  { value: TASK_STATUS.PENDING, label: "Pending", badgeClass: "bg-warning text-dark" },
  { value: TASK_STATUS.IN_PROGRESS, label: "In Progress", badgeClass: "bg-info text-dark" },
  { value: TASK_STATUS.COMPLETED, label: "Completed", badgeClass: "bg-success" },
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
    badgeClass: "bg-secondary-subtle text-secondary-emphasis",
  },
  {
    value: DSA_STATUS.IN_PROGRESS,
    label: "In Progress",
    badgeClass: "bg-info text-dark",
  },
  {
    value: DSA_STATUS.SOLVED_WITH_HINT,
    label: "Solved with Hint",
    badgeClass: "bg-warning text-dark",
  },
  {
    value: DSA_STATUS.SOLVED,
    label: "Solved",
    badgeClass: "bg-success",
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
