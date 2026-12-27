const TOKEN_KEY = "devday_auth_token";
const USER_KEY = "devday_auth_user";

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

export const AUTH_STORAGE_KEYS = {
  TOKEN_KEY,
  USER_KEY,
};

export const parseJwtPayload = (token) => {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const payload = JSON.parse(json);
    return payload && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token) => {
  const payload = parseJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return payload.exp <= nowSeconds;
};

const normalizeUser = (user) => {
  if (!user || typeof user !== "object") return null;
  const id = user.id ?? null;
  const email = typeof user.email === "string" ? user.email : null;
  const userName = typeof user.userName === "string" ? user.userName : null;
  if (id == null || !email) return null;
  return { id, email, userName };
};

export const getStoredToken = () => {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const clearStoredSession = () => {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage removal errors in restricted browser contexts.
  }
};

export const saveStoredSession = (authResponse) => {
  if (!canUseStorage()) return null;
  const token = typeof authResponse?.token === "string" ? authResponse.token : null;
  const user = normalizeUser(authResponse);
  if (!token || !user) return null;

  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage write errors in restricted browser contexts.
  }
  return { token, user };
};

export const getStoredSession = () => {
  const token = getStoredToken();
  if (!token || isTokenExpired(token)) {
    if (token) {
      clearStoredSession();
    }
    return { token: null, user: null };
  }

  let user = null;
  if (canUseStorage()) {
    try {
      const rawUser = window.localStorage.getItem(USER_KEY);
      if (rawUser) {
        user = normalizeUser(JSON.parse(rawUser));
      }
    } catch {
      user = null;
    }
  }

  if (!user) {
    const payload = parseJwtPayload(token);
    user = normalizeUser({
      id: payload?.userId,
      email: payload?.email || payload?.sub,
      userName: payload?.userName,
    });
  }

  if (!user) {
    clearStoredSession();
    return { token: null, user: null };
  }

  return { token, user };
};
