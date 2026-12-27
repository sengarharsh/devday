import { useState } from "react";
import { useAuth } from "../../context/useAuth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateLogin = ({ email, password }) => {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = "Email is required.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Invalid email format.";
  }

  if (!password || !password.trim()) {
    errors.password = "Password is required.";
  }

  return errors;
};

const Login = ({ onSwitchToRegister }) => {
  const { login, authMessage, clearAuthMessage } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    clearAuthMessage();
    setError(null);

    const validationErrors = validateLogin({ email, password });
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      setSubmitting(true);
      await login({
        email: email.trim(),
        password,
      });
    } catch (err) {
      const apiData = err.response?.data;
      if (apiData?.fieldErrors && typeof apiData.fieldErrors === "object") {
        setFieldErrors(apiData.fieldErrors);
      }
      if (!err.response) {
        setError("Unable to reach the server. Please try again.");
      } else {
        setError(apiData?.message || "Invalid email or password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {authMessage && (
        <div className="alert alert-warning py-2 small mb-3" role="alert">
          {authMessage}
        </div>
      )}

      {error && (
        <div className="alert alert-danger py-2 small mb-3" role="alert">
          {error}
        </div>
      )}

      <div className="mb-3">
        <label htmlFor="loginEmail" className="form-label fw-semibold small">
          Email
        </label>
        <input
          id="loginEmail"
          type="email"
          className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
          placeholder="you@example.com"
          value={email}
          onChange={handleEmailChange}
          disabled={submitting}
          autoComplete="email"
          autoFocus
        />
        {fieldErrors.email && (
          <div className="invalid-feedback">{fieldErrors.email}</div>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="loginPassword" className="form-label fw-semibold small">
          Password
        </label>
        <input
          id="loginPassword"
          type="password"
          className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
          placeholder="Enter your password"
          value={password}
          onChange={handlePasswordChange}
          disabled={submitting}
          autoComplete="current-password"
        />
        {fieldErrors.password && (
          <div className="invalid-feedback">{fieldErrors.password}</div>
        )}
      </div>

      <button
        type="submit"
        className="btn btn-primary w-100 fw-medium"
        disabled={submitting}
      >
        {submitting ? (
          <>
            <span
              className="spinner-border spinner-border-sm me-2"
              role="status"
              aria-hidden="true"
            />
            Signing in...
          </>
        ) : (
          "Sign In"
        )}
      </button>

      <div className="text-center mt-3 small text-muted">
        Don&apos;t have an account?{" "}
        <button
          type="button"
          className="btn btn-link btn-sm p-0 align-baseline text-decoration-none fw-semibold"
          onClick={onSwitchToRegister}
          disabled={submitting}
        >
          Create account
        </button>
      </div>
    </form>
  );
};

export default Login;
