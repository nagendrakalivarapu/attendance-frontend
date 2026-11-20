
/**
 * Attendance server configuration.
 * Supports campus-specific servers while restricting unsafe URLs.
 */

const API_KEY = "sa.apiBaseUrl";
const FACE_KEY = "sa.faceApiBaseUrl";

export const DEFAULT_API_BASE_URL =
    import.meta.env["VITE_API_URL"] ?? "http://localhost:8080/api";

export const DEFAULT_FACE_API_BASE_URL =
    import.meta.env["VITE_FACE_API_URL"] ?? "http://127.0.0.1:8000";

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

export function getFaceApiBaseUrl() {
    return getSafeUrl(FACE_KEY, DEFAULT_FACE_API_BASE_URL);
}

/** Uploaded profile pictures are served next to the API. */
export function getUploadsBaseUrl() {
    try {
        return `${new URL(getApiBaseUrl()).origin}/uploads`;
    } catch {
        return "http://localhost:8080/uploads";
    }
}

export function saveServerConfig(apiBaseUrl, faceApiBaseUrl) {
    const api = trimSlash(apiBaseUrl || "");
    const face = trimSlash(faceApiBaseUrl || "");

    if (api && !isAllowedUrl(api)) {
        throw new Error(
            "Invalid attendance server URL. Use HTTPS or localhost HTTP."
        );
    }

    if (face && !isAllowedUrl(face)) {
        throw new Error(
            "Invalid face recognition server URL. Use HTTPS or localhost HTTP."
        );
    }

    try {
        if (!api || api === trimSlash(DEFAULT_API_BASE_URL)) {
            window.localStorage.removeItem(API_KEY);
        } else {
            window.localStorage.setItem(API_KEY, api);
        }

        if (!face || face === trimSlash(DEFAULT_FACE_API_BASE_URL)) {
            window.localStorage.removeItem(FACE_KEY);
        } else {
            window.localStorage.setItem(FACE_KEY, face);
        }
    } catch {
        throw new Error("Unable to save server configuration.");
    }
}
