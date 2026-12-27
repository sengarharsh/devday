import { useState } from "react";
import { useAuth } from "../../context/useAuth";
import Login from "./Login";
import Register from "./Register";

const AuthPage = () => {
  const [mode, setMode] = useState("login");
  const { clearAuthMessage } = useAuth();

  const handleSwitchMode = (nextMode) => {
    clearAuthMessage();
    setMode(nextMode);
  };

  return (
    <div className="vh-100 overflow-auto page-bg-gradient d-flex align-items-center justify-content-center p-3">
      <div className="card shadow-sm border-0 w-100" style={{ maxWidth: "420px" }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <h3 className="fw-bold mb-1">DevDay</h3>
            <p className="text-muted small mb-0">
              {mode === "login"
                ? "Sign in to continue your preparation."
                : "Create an account to track your progress."}
            </p>
          </div>

          {mode === "login" ? (
            <Login onSwitchToRegister={() => handleSwitchMode("register")} />
          ) : (
            <Register onSwitchToLogin={() => handleSwitchMode("login")} />
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
