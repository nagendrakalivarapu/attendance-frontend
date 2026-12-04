/**
 * Attendance server configuration.
 * Supports campus-specific servers while restricting unsafe URLs.
 */

const API_KEY = "sa.apiBaseUrl";

if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem("sa.faceApiBaseUrl");
  } catch {
    // Ignore unavailable browser storage.
  }
}

export const DEFAULT_API_BASE_URL =
  import.meta.env["VITE_API_URL"] ?? "http://localhost:8080/api";

function trimSlash(value) {
  return value.trim().replace(/\/+$/, "");
}

function isAllowedUrl(value) {
  try {
    const url = new URL(value);

    // HTTPS is required outside local development.
    if (url.protocol === "https:") {
      return true;
    }

    // HTTP is permitted only for local development.
    return (
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "::1"].includes(url.hostname)
    );
  } catch {
    return false;
  }
}

function read(key) {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getSafeUrl(key, defaultUrl) {
  const saved = read(key);

  if (!saved) {
    return trimSlash(defaultUrl);
  }

  const candidate = trimSlash(saved);

  if (isAllowedUrl(candidate)) {
    return candidate;
  }

  // Discard an invalid saved URL.
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors.
  }

  return trimSlash(defaultUrl);
}

export function getApiBaseUrl() {
  return getSafeUrl(API_KEY, DEFAULT_API_BASE_URL);
}

/** Uploaded profile pictures are served next to the API. */
export function getUploadsBaseUrl() {
  try {
    return `${new URL(getApiBaseUrl()).origin}/uploads`;
  } catch {
    return "http://localhost:8080/uploads";
  }
}

export function saveServerConfig(apiBaseUrl) {
  const api = trimSlash(apiBaseUrl || "");

  if (api && !isAllowedUrl(api)) {
    throw new Error(
      "Invalid attendance server URL. Use HTTPS or localhost HTTP.",
    );
  }

  try {
    if (!api || api === trimSlash(DEFAULT_API_BASE_URL)) {
      window.localStorage.removeItem(API_KEY);
    } else {
      window.localStorage.setItem(API_KEY, api);
    }

    // Remove the legacy Python face-service URL from older browser installs.
    window.localStorage.removeItem("sa.faceApiBaseUrl");
  } catch {
    throw new Error("Unable to save server configuration.");
  }
}
