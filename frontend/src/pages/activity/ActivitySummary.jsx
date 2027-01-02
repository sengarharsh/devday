import { useMemo } from "react";
import StatLine from "../../components/ui/StatLine";

const formatMinutes = (minutes) => {
  if (!minutes && minutes !== 0) return "0 mins";
  return `${minutes} mins`;
};

const ActivitySummary = ({ activities = [] }) => {
  const { totalMinutes, dsaMinutes, mostActiveCategory } = useMemo(() => {
    let total = 0;
    let dsa = 0;
    const categoryTotals = {};

    activities.forEach((act) => {
      const mins = act.duration ?? act.durationMinutes ?? 0;
      total += mins;
      if (act.type?.toUpperCase() === "DSA") {
        dsa += mins;
      }
      if (act.type) {
        categoryTotals[act.type] = (categoryTotals[act.type] || 0) + mins;
      }
    });

    let topCategory = "—";
    let maxMins = 0;
    Object.entries(categoryTotals).forEach(([cat, mins]) => {
      if (mins > maxMins) {
        maxMins = mins;
        topCategory = cat;
      }
    });

    return {
      totalMinutes: total,
      dsaMinutes: dsa,
      mostActiveCategory: topCategory,
    };
  }, [activities]);

  return (
    <StatLine
      items={[
        {
          id: "total-time",
          label: "Total Time Today",
          value: formatMinutes(totalMinutes),
        },
        {
          id: "activities-count",
          label: "Activities Logged",
          value: activities.length,
        },
        {
          id: "dsa-time",
          label: "DSA Time",
          value: formatMinutes(dsaMinutes),
        },
        {
          id: "top-category",
          label: "Top Category",
          value: mostActiveCategory,
        },
      ]}
    />
  );
};

export default ActivitySummary;
