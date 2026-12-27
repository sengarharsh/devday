import { useState } from "react";
import { useAuth } from "../../context/useAuth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateRegister = ({ userName, email, password }) => {
  const errors = {};
  const trimmedUserName = userName.trim();
  const trimmedEmail = email.trim();

  if (!trimmedUserName) {
    errors.userName = "Username is required.";
  } else if (trimmedUserName.length > 255) {
    errors.userName = "Username must not exceed 255 characters.";
  }

  if (!trimmedEmail) {
    errors.email = "Email is required.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Invalid email format.";
  } else if (trimmedEmail.length > 255) {
    errors.email = "Email must not exceed 255 characters.";
  }

  if (!password || !password.trim()) {
    errors.password = "Password is required.";
  } else if (password.length < 6 || password.length > 72) {
    errors.password = "Password must be between 6 and 72 characters.";
  }

  return errors;
};

const Register = ({ onSwitchToLogin }) => {
  const { register, authMessage, clearAuthMessage } = useAuth();
  const [userName, setUserName] = useState("");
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

    const validationErrors = validateRegister({ userName, email, password });
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      setSubmitting(true);
      await register({
        userName: userName.trim(),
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
        setError(apiData?.message || "Failed to create account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFieldChange = (field, setter) => (e) => {
    setter(e.target.value);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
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
        <label htmlFor="registerUserName" className="form-label fw-semibold small">
          Username
        </label>
        <input
          id="registerUserName"
          type="text"
          className={`form-control ${fieldErrors.userName ? "is-invalid" : ""}`}
          placeholder="Your name"
          value={userName}
          onChange={handleFieldChange("userName", setUserName)}
          disabled={submitting}
          autoComplete="name"
          autoFocus
        />
        {fieldErrors.userName && (
          <div className="invalid-feedback">{fieldErrors.userName}</div>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="registerEmail" className="form-label fw-semibold small">
          Email
        </label>
        <input
          id="registerEmail"
          type="email"
          className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
          placeholder="you@example.com"
          value={email}
          onChange={handleFieldChange("email", setEmail)}
          disabled={submitting}
          autoComplete="email"
        />
        {fieldErrors.email && (
          <div className="invalid-feedback">{fieldErrors.email}</div>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="registerPassword" className="form-label fw-semibold small">
          Password
        </label>
        <input
          id="registerPassword"
          type="password"
          className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
          placeholder="6–72 characters"
          value={password}
          onChange={handleFieldChange("password", setPassword)}
          disabled={submitting}
          autoComplete="new-password"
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
            Creating account...
          </>
        ) : (
          "Create Account"
        )}
      </button>

      <div className="text-center mt-3 small text-muted">
        Already have an account?{" "}
        <button
          type="button"
          className="btn btn-link btn-sm p-0 align-baseline text-decoration-none fw-semibold"
          onClick={onSwitchToLogin}
          disabled={submitting}
        >
          Sign in
        </button>
      </div>
    </form>
  );
};

export default Register;
