import axios from "axios";
import {
  clearStoredSession,
  getStoredToken,
  isTokenExpired,
} from "../utils/authStorage";

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
};

const isAuthEndpoint = (url = "") => {
  try {
    const pathname = new URL(url, "http://localhost").pathname;
    return pathname === "/api/auth/login" || pathname === "/api/auth/register";
  } catch {
    return false;
  }
};

const notifyUnauthorized = (message) => {
  if (!getStoredToken()) return;
  clearStoredSession();
  if (unauthorizedHandler) {
    unauthorizedHandler(message);
  }
};

const customAxios = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

customAxios.interceptors.request.use(
  (config) => {
    if (isAuthEndpoint(config.url)) {
      return config;
    }

    const token = getStoredToken();
    if (!token) {
      return config;
    }

    if (isTokenExpired(token)) {
      const message = "Your session has expired. Please sign in again.";
      notifyUnauthorized(message);
      const expiredError = new Error(message);
      expiredError.response = {
        status: 401,
        data: { status: 401, error: "Unauthorized", message },
      };
      return Promise.reject(expiredError);
    }

    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

customAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !isAuthEndpoint(error.config?.url)
    ) {
      notifyUnauthorized("Your session has expired. Please sign in again.");
    }
    return Promise.reject(error);
  }
);

export default customAxios;
