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
    <main className="dd-auth-page">
      <section className="dd-auth-panel" aria-labelledby="auth-heading">
        <div className="mb-4">
          <div className="dd-brand mb-3">
            <span className="dd-brand-mark" aria-hidden="true" />
            DevDay
          </div>
          <h1
            id="auth-heading"
            className="fw-semibold mb-1"
            style={{ fontSize: "1.25rem", letterSpacing: "-0.02em" }}
          >
            {mode === "login" ? "Sign in" : "Create account"}
          </h1>
          <p className="dd-text-muted small mb-0">
            {mode === "login"
              ? "Continue your daily interview preparation."
              : "Track your questions, tasks, and practice sessions."}
          </p>
        </div>

        {mode === "login" ? (
          <Login onSwitchToRegister={() => handleSwitchMode("register")} />
        ) : (
          <Register onSwitchToLogin={() => handleSwitchMode("login")} />
        )}
      </section>
    </main>
  );
};

export default AuthPage;
