import { useAuth } from "../context/useAuth";

const Navbar = () => {
  const { user, logout } = useAuth();
  const displayName = user?.userName || user?.email || "Account";

  return (
    <nav className="navbar navbar-expand bg-white border-bottom px-3 py-2 flex-shrink-0">
      <div className="container-fluid p-0 d-flex justify-content-between align-items-center gap-2">
        <span className="navbar-brand fw-bold mb-0">DevDay</span>
        <div className="d-flex align-items-center gap-2">
          <span
            className="badge bg-light text-dark border px-3 py-2 rounded-pill fw-medium"
            title={user?.email || ""}
          >
            {displayName}
            {user?.userName && user?.email && (
              <span className="text-muted fw-normal ms-2 d-none d-sm-inline">
                {user.email}
              </span>
            )}
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
