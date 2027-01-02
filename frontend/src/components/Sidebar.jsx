const menuItems = [
  { name: "Dashboard", key: "dashboard" },
  { name: "Tasks", key: "tasks" },
  { name: "DSA", key: "dsa" },
  { name: "Activity", key: "activity" },
  { name: "Brain Dump", key: "brain-dump" },
];

const Sidebar = ({ activePage = "dashboard", onSelectPage }) => {
  return (
    <nav aria-label="Main navigation">
      {menuItems.map((item) => {
        const isActive = item.key === activePage;
        return (
          <button
            key={item.key}
            type="button"
            className={`dd-nav-item ${isActive ? "is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onSelectPage && onSelectPage(item.key)}
          >
            {item.name}
          </button>
        );
      })}
    </nav>
  );
};

export default Sidebar;
