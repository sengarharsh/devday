export const WEEKDAY_LABELS_MON_FIRST = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

const WEEKDAY_LABELS_SUN_FIRST = ["", "Mon", "", "Wed", "", "Fri", ""];

const MONTH_SHORT_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a timestamp into a local Date without shifting naive ISO date strings to UTC.
 */
export const parseLocalDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    const dateOnlyMatch = DATE_ONLY_PATTERN.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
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
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Formats a Date as YYYY-MM-DD in the user's local calendar.
 */
export const formatLocalDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDateKey = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const addCalendarDays = (date, deltaDays) => {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + deltaDays);
  return next;
};

export const formatDisplayDate = (dateOrKey) => {
  const date =
    typeof dateOrKey === "string" ? parseLocalDate(dateOrKey) : dateOrKey;
  if (!date) return "—";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const formatDurationCompact = (totalMinutes) => {
  if (!totalMinutes || totalMinutes <= 0) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
};

const getActivityMinutes = (activity) => {
  const raw = activity?.duration ?? activity?.durationMinutes ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
};

const getIntensityLevel = (value, maxValue, count = value) => {
  if (count <= 0) return 0;
  if (maxValue <= 0 || value <= 0) return 1;
  const ratio = value / maxValue;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
};

/**
 * Aggregates activities by local calendar day (YYYY-MM-DD).
 */
export const aggregateActivitiesByDay = (activities = []) => {
  const map = new Map();

  activities.forEach((activity) => {
    const date = parseLocalDate(activity?.createdAt);
    if (!date) return;

    const key = formatLocalDateKey(date);
    const minutes = getActivityMinutes(activity);
    const existing = map.get(key);

    if (existing) {
      existing.count += 1;
      existing.minutes += minutes;
    } else {
      map.set(key, {
        dateKey: key,
        count: 1,
        minutes,
      });
    }
  });

  return map;
};

/**
 * Computes current streak (consecutive local days ending today or yesterday).
 */
export const calculateStreak = (activities = [], referenceDate = new Date()) => {
  if (!activities || activities.length === 0) return 0;

  const activeDates = new Set();
  activities.forEach((act) => {
    const date = parseLocalDate(act?.createdAt);
    if (date) {
      activeDates.add(formatLocalDateKey(date));
    }
  });

  if (activeDates.size === 0) return 0;

  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const todayKey = formatLocalDateKey(today);
  const yesterday = addCalendarDays(today, -1);
  const yesterdayKey = formatLocalDateKey(yesterday);

  let cursor = activeDates.has(todayKey)
    ? today
    : activeDates.has(yesterdayKey)
    ? yesterday
    : null;
  if (!cursor) return 0;

  let streak = 0;
  while (activeDates.has(formatLocalDateKey(cursor))) {
    streak += 1;
    cursor = addCalendarDays(cursor, -1);
  }

  return streak;
};

/**
 * Computes longest consecutive-day streak across all recorded activities.
 */
export const calculateLongestStreak = (dayMap) => {
  const sortedKeys = Array.from(dayMap.keys()).sort();
  if (sortedKeys.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < sortedKeys.length; i += 1) {
    const expectedNextKey = formatLocalDateKey(
      addCalendarDays(parseDateKey(sortedKeys[i - 1]), 1)
    );
    if (sortedKeys[i] === expectedNextKey) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }

  return longest;
};

/**
 * Computes summary statistics across all recorded activities.
 */
export const buildActivitySummary = (
  activities = [],
  referenceDate = new Date()
) => {
  const dayMap = aggregateActivitiesByDay(activities);
  let totalMinutes = 0;
  let totalSessions = 0;
  let mostActiveDay = null;

  dayMap.forEach((entry) => {
    totalSessions += entry.count;
    totalMinutes += entry.minutes;

    if (
      !mostActiveDay ||
      entry.minutes > mostActiveDay.minutes ||
      (entry.minutes === mostActiveDay.minutes &&
        entry.count > mostActiveDay.count) ||
      (entry.minutes === mostActiveDay.minutes &&
        entry.count === mostActiveDay.count &&
        entry.dateKey > mostActiveDay.dateKey)
    ) {
      mostActiveDay = { ...entry };
    }
  });

  return {
    totalSessions,
    totalMinutes,
    activeDays: dayMap.size,
    currentStreak: calculateStreak(activities, referenceDate),
    longestStreak: calculateLongestStreak(dayMap),
    mostActiveDay,
  };
};

/**
 * Builds a GitHub-style calendar matrix (Sunday-start weeks ending today).
 */
export const buildCalendarGrid = (
  activities = [],
  weeks = 53,
  referenceDate = new Date()
) => {
  const dayMap = aggregateActivitiesByDay(activities);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const todayKey = formatLocalDateKey(today);

  // Sunday-start week containing today
  const endWeekStart = addCalendarDays(today, -today.getDay());
  const gridStart = addCalendarDays(endWeekStart, -(weeks - 1) * 7);

  let maxMinutesInGrid = 0;
  const columns = [];
  const monthLabels = [];
  let lastMonthSeen = -1;

  for (let col = 0; col < weeks; col += 1) {
    const colDays = [];
    let label = "";

    for (let row = 0; row < 7; row += 1) {
      const cellDate = addCalendarDays(gridStart, col * 7 + row);
      const dateKey = formatLocalDateKey(cellDate);
      const isFuture = cellDate.getTime() > today.getTime();
      const entry = isFuture ? null : dayMap.get(dateKey);
      const count = entry?.count || 0;
      const minutes = entry?.minutes || 0;

      if (minutes > maxMinutesInGrid) {
        maxMinutesInGrid = minutes;
      }

      colDays.push({
        dateKey,
        date: cellDate,
        col,
        row,
        count,
        minutes,
        isFuture,
        isToday: dateKey === todayKey,
        level: 0,
      });
    }

    const firstValidDay = colDays.find((d) => !d.isFuture);
    if (firstValidDay) {
      const monthStartDay = colDays.find(
        (d) => !d.isFuture && d.date.getDate() === 1
      );
      if (monthStartDay) {
        label = MONTH_SHORT_LABELS[monthStartDay.date.getMonth()];
        lastMonthSeen = monthStartDay.date.getMonth();
      } else if (col === 0) {
        label = MONTH_SHORT_LABELS[firstValidDay.date.getMonth()];
        lastMonthSeen = firstValidDay.date.getMonth();
      } else if (firstValidDay.date.getMonth() !== lastMonthSeen) {
        label = MONTH_SHORT_LABELS[firstValidDay.date.getMonth()];
        lastMonthSeen = firstValidDay.date.getMonth();
      }
    }

    // Prevent label crowding when month 1st appears right after col 0
    if (col === 1 && label && monthLabels[0]?.label) {
      monthLabels[0].label = "";
    }

    monthLabels.push({ col, label });
    columns.push(colDays);
  }

  const allCells = [];
  columns.forEach((colDays) => {
    colDays.forEach((cell) => {
      if (!cell.isFuture) {
        cell.level = getIntensityLevel(cell.minutes, maxMinutesInGrid, cell.count);
      }
      allCells.push(cell);
    });
  });

  return {
    columns,
    monthLabels,
    rowLabels: WEEKDAY_LABELS_SUN_FIRST,
    todayKey,
    maxMinutesInGrid,
    flatValidCells: allCells.filter((cell) => !cell.isFuture),
  };
};

/**
 * Builds a 7 (Mon-Sun) x 24 (00-23) session count matrix from real createdAt timestamps.
 * Does NOT distribute session duration across hours.
 */
export const buildHourlyMatrix = (activities = []) => {
  const counts = Array.from({ length: 7 }, () => Array(24).fill(0));
  let maxCount = 0;
  let totalDatedSessions = 0;

  activities.forEach((activity) => {
    const date = parseLocalDate(activity?.createdAt);
    if (!date) return;

    // Convert JS getDay() (0=Sun..6=Sat) to Mon=0..Sun=6
    const row = (date.getDay() + 6) % 7;
    const hour = date.getHours();
    counts[row][hour] += 1;
    totalDatedSessions += 1;

    if (counts[row][hour] > maxCount) {
      maxCount = counts[row][hour];
    }
  });

  const rows = WEEKDAY_LABELS_MON_FIRST.map((label, rowIndex) => ({
    label,
    rowIndex,
    cells: counts[rowIndex].map((count, hour) => ({
      row: rowIndex,
      hour,
      weekday: label,
      count,
      level: getIntensityLevel(count, maxCount, count),
    })),
  }));

  return {
    rows,
    maxCount,
    totalDatedSessions,
  };
};
