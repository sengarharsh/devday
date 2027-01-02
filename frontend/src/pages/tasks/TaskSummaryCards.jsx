import StatLine from "../../components/ui/StatLine";

const TaskSummaryCards = ({
  activeCount,
  completedTodayCount,
  dailyTasksTotal,
  dailyTasksCompleted,
}) => {
  return (
    <StatLine
      items={[
        {
          id: "active",
          label: "Active",
          value: activeCount,
          detail: "pending & in progress",
        },
        {
          id: "completed-today",
          label: "Completed Today",
          value: completedTodayCount,
          detail: "finished today",
        },
        {
          id: "daily",
          label: "Daily Tasks",
          value: `${dailyTasksCompleted}/${dailyTasksTotal}`,
          detail: "completed",
        },
      ]}
    />
  );
};

export default TaskSummaryCards;
