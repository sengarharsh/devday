import { useState } from "react";
import { useAuth } from "../../context/useAuth";
import ErrorBanner from "../../components/ui/ErrorBanner";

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
        <ErrorBanner
          message={authMessage}
          variant="notice"
          className="mb-3"
        />
      )}

      {error && (
        <ErrorBanner
          message={error}
          variant="danger"
          className="mb-3"
        />
      )}

      <div className="mb-3">
        <label htmlFor="registerUserName" className="form-label">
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
          aria-invalid={Boolean(fieldErrors.userName)}
          aria-describedby={
            fieldErrors.userName ? "registerUserNameError" : undefined
          }
          autoFocus
        />
        {fieldErrors.userName && (
          <div id="registerUserNameError" className="invalid-feedback">
            {fieldErrors.userName}
          </div>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="registerEmail" className="form-label">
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
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={
            fieldErrors.email ? "registerEmailError" : undefined
          }
        />
        {fieldErrors.email && (
          <div id="registerEmailError" className="invalid-feedback">
            {fieldErrors.email}
          </div>
        )}
      </div>

      <div className="mb-4">
        <label htmlFor="registerPassword" className="form-label">
          Password
        </label>
        <input
          id="registerPassword"
          type="password"
          className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
          placeholder="6 to 72 characters"
          value={password}
          onChange={handleFieldChange("password", setPassword)}
          disabled={submitting}
          autoComplete="new-password"
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={
            fieldErrors.password ? "registerPasswordError" : undefined
          }
        />
        {fieldErrors.password && (
          <div id="registerPasswordError" className="invalid-feedback">
            {fieldErrors.password}
          </div>
        )}
      </div>

      <button
        type="submit"
        className="btn btn-primary w-100"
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
          "Create account"
        )}
      </button>

      <div className="text-center mt-4 small dd-text-muted">
        Already have an account?{" "}
        <button
          type="button"
          className="dd-inline-link"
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
