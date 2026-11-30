
import {
  getApiBaseUrl,
  getFaceApiBaseUrl,
} from "./server-config";

// Authentication storage keys.
export const TOKEN_KEY = "token";
export const USER_KEY = "user";

// --------------------------------------------------
// API ERROR
// --------------------------------------------------

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// --------------------------------------------------
// URL BUILDER
// --------------------------------------------------

function buildUrl(base, path, params) {
  const normalizedBase = base.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/")
      ? path
      : `/${path}`;

  const url = new URL(`${normalizedBase}${normalizedPath}`);

  if (params && typeof params === "object") {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

// --------------------------------------------------
// RESPONSE PARSER
// --------------------------------------------------

async function parseBody(response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// --------------------------------------------------
// ERROR MESSAGE
// --------------------------------------------------

export function messageFrom(data, fallback) {
  if (
      data &&
      typeof data === "object" &&
      typeof data.message === "string" &&
      data.message.trim()
  ) {
    return data.message;
  }

  if (
      typeof data === "string" &&
      data.trim() &&
      !data.trim().startsWith("<")
  ) {
    return data;
  }

  return fallback;
}

// --------------------------------------------------
// JWT TOKEN MANAGEMENT
// --------------------------------------------------

function getStoredToken() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// --------------------------------------------------
// CENTRAL API REQUEST HANDLER
// --------------------------------------------------

async function request(method, path, options = {}) {
  const normalizedMethod = method.toUpperCase();

  const headers = new Headers(options.headers || {});

  headers.set("Accept", "application/json");

  // Attach the JWT automatically.
  const token = getStoredToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let body;

  if (
      typeof FormData !== "undefined" &&
      options.body instanceof FormData
  ) {
    // Browser generates the multipart boundary.
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  let response;

  try {
    response = await fetch(
        buildUrl(
            getApiBaseUrl(),
            path,
            options.params,
        ),
        {
          method: normalizedMethod,
          headers,
          body: body ?? null,
          credentials: "omit",
        },
    );
  } catch (error) {
    throw new ApiError(
        `Cannot connect to the attendance server at ${getApiBaseUrl()}. Check that Spring Boot is running and your frontend origin is allowed by CORS.`,
        0,
        error?.message ?? null,
    );
  }

  const data = await parseBody(response);

  if (!response.ok) {
    throw new ApiError(
        messageFrom(
            data,
            `Request failed (${response.status}).`,
        ),
        response.status,
        data,
    );
  }

  return data;
}

// --------------------------------------------------
// API METHODS
// --------------------------------------------------

export const api = {
  get: (path, params) =>
      request("GET", path, { params }),

  post: (path, body) =>
      request("POST", path, { body }),

  put: (path, body, params) =>
      request("PUT", path, { body, params }),

  patch: (path, body, params) =>
      request("PATCH", path, { body, params }),

  delete: (path) =>
      request("DELETE", path),
};

// --------------------------------------------------
// ERROR HANDLING HELPERS
// --------------------------------------------------

export function errorMessage(
    error,
    fallback = "Something went wrong.",
) {
  if (error instanceof ApiError) {
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export function asArray(value) {
  return Array.isArray(value) ? value : [];
}

// --------------------------------------------------
// FACE API HEALTH CHECK
// --------------------------------------------------

export async function checkFaceHealth() {
  try {
    const response = await fetch(
        `${getFaceApiBaseUrl().replace(/\/+$/, "")}/face/health`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          credentials: "omit",
        },
    );

    return response.ok;
  } catch {
    return false;
  }
}
