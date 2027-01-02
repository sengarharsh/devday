import { useMemo, useRef, useState } from "react";
import Modal from "../../components/ui/Modal";
import StatLine from "../../components/ui/StatLine";
import ErrorBanner from "../../components/ui/ErrorBanner";
import {
  buildActivitySummary,
  buildCalendarGrid,
  buildHourlyMatrix,
  formatDisplayDate,
  formatDurationCompact,
} from "../../utils/activityHeatmap";

const formatHourRange = (hour) => {
  const start = String(hour).padStart(2, "0");
  return `${start}:00–${start}:59`;
};

const formatSessionCount = (count) => {
  return `${count} ${count === 1 ? "session" : "sessions"}`;
};

const formatCalendarAriaLabel = (cell) => {
  const dateText = formatDisplayDate(cell.date);
  if (cell.count === 0) {
    return `${dateText}: no activity recorded`;
  }
  return `${dateText}: ${formatSessionCount(cell.count)}, ${formatDurationCompact(
    cell.minutes
  )} total`;
};

const formatHourAriaLabel = (cell) => {
  const range = formatHourRange(cell.hour);
  if (cell.count === 0) {
    return `${cell.weekday} ${range}: no sessions recorded`;
  }
  return `${cell.weekday} ${range}: ${formatSessionCount(cell.count)} recorded`;
};

const HeatmapLegend = ({ label }) => (
  <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
    <span className="small dd-text-muted">{label}</span>
    <div className="dd-heatmap-legend" aria-hidden="true">
      <span className="me-1">Less</span>
      {[0, 1, 2, 3, 4].map((level) => (
        <span key={level} className={`dd-heat-cell is-level-${level}`} />
      ))}
      <span className="ms-1">More</span>
    </div>
  </div>
);

const ActivityHeatmapContent = ({ activities, onClose }) => {
  const [mode, setMode] = useState("calendar"); // "calendar" | "hours"

  const summary = useMemo(
    () => buildActivitySummary(activities),
    [activities]
  );
  const calendar = useMemo(
    () => buildCalendarGrid(activities, 53),
    [activities]
  );
  const hourly = useMemo(
    () => buildHourlyMatrix(activities),
    [activities]
  );

  const [selectedDayKey, setSelectedDayKey] = useState(calendar.todayKey);
  const [selectedHourKey, setSelectedHourKey] = useState("0-0");

  const dayCellRefs = useRef(new Map());
  const hourCellRefs = useRef(new Map());

  const validDayKeys = useMemo(
    () => new Set(calendar.flatValidCells.map((cell) => cell.dateKey)),
    [calendar.flatValidCells]
  );

  const activeDayKey = validDayKeys.has(selectedDayKey)
    ? selectedDayKey
    : calendar.todayKey;

  const activeDayCell = useMemo(
    () =>
      calendar.flatValidCells.find((cell) => cell.dateKey === activeDayKey) ||
      calendar.flatValidCells[calendar.flatValidCells.length - 1] ||
      null,
    [calendar.flatValidCells, activeDayKey]
  );

  const activeHourCell = useMemo(() => {
    const [rowStr, hourStr] = selectedHourKey.split("-");
    const row = Number(rowStr);
    const hour = Number(hourStr);
    return hourly.rows[row]?.cells[hour] || hourly.rows[0]?.cells[0] || null;
  }, [hourly.rows, selectedHourKey]);

  const handleDayKeyDown = (e, cell) => {
    const flat = calendar.flatValidCells;
    const currentIndex = flat.findIndex((c) => c.dateKey === cell.dateKey);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (e.key === "ArrowUp") nextIndex = currentIndex - 1;
    else if (e.key === "ArrowDown") nextIndex = currentIndex + 1;
    else if (e.key === "ArrowLeft") nextIndex = currentIndex - 7;
    else if (e.key === "ArrowRight") nextIndex = currentIndex + 7;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = flat.length - 1;

    if (nextIndex === null) return;
    e.preventDefault();

    const clamped = Math.max(0, Math.min(flat.length - 1, nextIndex));
    const target = flat[clamped];
    if (!target) return;

    setSelectedDayKey(target.dateKey);
    const node = dayCellRefs.current.get(target.dateKey);
    if (node) node.focus();
  };

  const handleHourKeyDown = (e, cell) => {
    let nextRow = cell.row;
    let nextHour = cell.hour;

    if (e.key === "ArrowUp") nextRow -= 1;
    else if (e.key === "ArrowDown") nextRow += 1;
    else if (e.key === "ArrowLeft") nextHour -= 1;
    else if (e.key === "ArrowRight") nextHour += 1;
    else if (e.key === "Home") {
      nextRow = 0;
      nextHour = 0;
    } else if (e.key === "End") {
      nextRow = 6;
      nextHour = 23;
    } else {
      return;
    }

    e.preventDefault();
    nextRow = Math.max(0, Math.min(6, nextRow));
    nextHour = Math.max(0, Math.min(23, nextHour));

    const nextKey = `${nextRow}-${nextHour}`;
    setSelectedHourKey(nextKey);
    const node = hourCellRefs.current.get(nextKey);
    if (node) node.focus();
  };

  const mostActiveShortDate = summary.mostActiveDay
    ? formatDisplayDate(summary.mostActiveDay.dateKey).replace(/,\s\d{4}$/, "")
    : "—";

  const mostActiveDetail = summary.mostActiveDay
    ? `${formatSessionCount(summary.mostActiveDay.count)} · ${formatDurationCompact(
        summary.mostActiveDay.minutes
      )}`
    : "No activity yet";

  const summaryItems = [
    {
      id: "sessions",
      label: "Total Sessions",
      value: summary.totalSessions,
      detail: `${summary.activeDays} active ${
        summary.activeDays === 1 ? "day" : "days"
      }`,
    },
    {
      id: "time",
      label: "Total Time",
      value: formatDurationCompact(summary.totalMinutes),
      detail: "all recorded",
    },
    {
      id: "current-streak",
      label: "Current Streak",
      value: `${summary.currentStreak} ${
        summary.currentStreak === 1 ? "day" : "days"
      }`,
      detail: summary.currentStreak > 0 ? "active" : "not active",
    },
    {
      id: "longest-streak",
      label: "Longest Streak",
      value: `${summary.longestStreak} ${
        summary.longestStreak === 1 ? "day" : "days"
      }`,
      detail: "all time",
    },
    {
      id: "most-active",
      label: "Most Active Day",
      value: mostActiveShortDate,
      detail: mostActiveDetail,
    },
  ];

  return (
    <>
      <div className="dd-modal-body dd-stack-4">
        <StatLine items={summaryItems} />

        {summary.totalSessions === 0 && (
          <ErrorBanner
            variant="notice"
            message="No activity sessions recorded yet. Log an activity to start filling your heatmap."
          />
        )}

        <div>
          <div
            className="dd-tabs mb-3"
            role="tablist"
            aria-label="Activity heatmap view mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "calendar"}
              className={`dd-tab ${mode === "calendar" ? "is-active" : ""}`}
              onClick={() => setMode("calendar")}
            >
              Calendar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "hours"}
              className={`dd-tab ${mode === "hours" ? "is-active" : ""}`}
              onClick={() => setMode("hours")}
            >
              By hour
            </button>
          </div>

          {mode === "calendar" ? (
            <div className="dd-stack-3">
              <div className="dd-heatmap-scroll">
                <div
                  className="dd-heatmap-calendar"
                  role="grid"
                  aria-label="Activity calendar heatmap, last 53 weeks"
                >
                  <div className="dd-heatmap-months" aria-hidden="true">
                    {calendar.monthLabels.map((m) => (
                      <span key={m.col} className="dd-heatmap-month-cell">
                        {m.label}
                      </span>
                    ))}
                  </div>

                  <div className="dd-heatmap-body">
                    <div className="dd-heatmap-weekdays" aria-hidden="true">
                      {calendar.rowLabels.map((label, idx) => (
                        <span key={idx} className="dd-heatmap-weekday">
                          {label}
                        </span>
                      ))}
                    </div>

                    <div className="dd-heatmap-weeks">
                      {calendar.columns.map((week, colIndex) => (
                        <div
                          key={colIndex}
                          className="dd-heatmap-week"
                          role="row"
                        >
                          {week.map((cell) => {
                            if (cell.isFuture) {
                              return (
                                <span
                                  key={cell.dateKey}
                                  className="dd-heat-cell-future"
                                  aria-hidden="true"
                                />
                              );
                            }

                            const isSelected = cell.dateKey === activeDayKey;
                            return (
                              <button
                                key={cell.dateKey}
                                ref={(el) => {
                                  if (el) {
                                    dayCellRefs.current.set(cell.dateKey, el);
                                  } else {
                                    dayCellRefs.current.delete(cell.dateKey);
                                  }
                                }}
                                type="button"
                                role="gridcell"
                                tabIndex={isSelected ? 0 : -1}
                                className={`dd-heat-cell is-level-${cell.level} ${
                                  cell.isToday ? "is-today" : ""
                                } ${isSelected ? "is-active" : ""}`}
                                aria-label={formatCalendarAriaLabel(cell)}
                                onMouseEnter={() =>
                                  setSelectedDayKey(cell.dateKey)
                                }
                                onFocus={() => setSelectedDayKey(cell.dateKey)}
                                onClick={() => setSelectedDayKey(cell.dateKey)}
                                onKeyDown={(e) => handleDayKeyDown(e, cell)}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="dd-heatmap-readout" aria-live="polite">
                {activeDayCell ? (
                  <>
                    <span>{formatDisplayDate(activeDayCell.date)}</span>
                    <span>
                      {activeDayCell.count === 0
                        ? "No activity recorded"
                        : `${formatSessionCount(
                            activeDayCell.count
                          )} · ${formatDurationCompact(activeDayCell.minutes)}`}
                    </span>
                  </>
                ) : (
                  <span className="dd-text-muted">
                    Hover or focus a day to inspect activity.
                  </span>
                )}
              </div>

              <HeatmapLegend label="Last 53 weeks (local date). Intensity reflects total learning minutes." />
            </div>
          ) : (
            <div className="dd-stack-3">
              <div className="dd-heatmap-scroll">
                <div
                  className="dd-heatmap-hours"
                  role="grid"
                  aria-label="Activity sessions by weekday and local hour"
                >
                  <div className="dd-heatmap-hour-axis" aria-hidden="true">
                    <span />
                    {Array.from({ length: 24 }, (_, hour) => (
                      <span key={hour} className="dd-heatmap-hour-label">
                        {hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}
                      </span>
                    ))}
                  </div>

                  {hourly.rows.map((row) => (
                    <div
                      key={row.label}
                      className="dd-heatmap-hour-row"
                      role="row"
                    >
                      <span className="dd-heatmap-weekday" aria-hidden="true">
                        {row.label}
                      </span>
                      {row.cells.map((cell) => {
                        const key = `${cell.row}-${cell.hour}`;
                        const isSelected = key === selectedHourKey;
                        return (
                          <button
                            key={key}
                            ref={(el) => {
                              if (el) {
                                hourCellRefs.current.set(key, el);
                              } else {
                                hourCellRefs.current.delete(key);
                              }
                            }}
                            type="button"
                            role="gridcell"
                            tabIndex={isSelected ? 0 : -1}
                            className={`dd-heat-cell is-level-${cell.level} ${
                              isSelected ? "is-active" : ""
                            }`}
                            aria-label={formatHourAriaLabel(cell)}
                            onMouseEnter={() => setSelectedHourKey(key)}
                            onFocus={() => setSelectedHourKey(key)}
                            onClick={() => setSelectedHourKey(key)}
                            onKeyDown={(e) => handleHourKeyDown(e, cell)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div className="dd-heatmap-readout" aria-live="polite">
                {activeHourCell ? (
                  <>
                    <span>
                      {activeHourCell.weekday} ·{" "}
                      {formatHourRange(activeHourCell.hour)}
                    </span>
                    <span>
                      {activeHourCell.count === 0
                        ? "No sessions recorded"
                        : formatSessionCount(activeHourCell.count)}
                    </span>
                  </>
                ) : (
                  <span className="dd-text-muted">
                    Hover or focus a slot to inspect session counts.
                  </span>
                )}
              </div>

              <HeatmapLegend label="Sessions logged by local weekday and hour (duration is not split across hours)." />
            </div>
          )}
        </div>
      </div>

      <div className="dd-modal-footer">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </>
  );
};

const ActivityHeatmapModal = ({ isOpen, onClose, activities = [] }) => {
  if (!isOpen) return null;

  return (
    <Modal isOpen onClose={onClose} title="Activity Heatmap" size="xl">
      <ActivityHeatmapContent activities={activities} onClose={onClose} />
    </Modal>
  );
};

export default ActivityHeatmapModal;
