## Project rules

- This app is a JavaScript React frontend for the school's Spring Boot API and FastAPI face service. All API calls go through `src/lib/api.js`; authenticated requests use the HttpOnly session cookie and an in-memory CSRF token. The backend lives outside this repo.
- Server addresses come from `VITE_API_URL` / `VITE_FACE_API_URL` with a per-browser override in `src/lib/server-config.js` — each campus runs its own servers.
- Role areas are layout routes (`admin.jsx`, `teacher.jsx`, `student.jsx`) wrapped in `RoleLayout`; pages fetch with TanStack Query inside the gate because the session only exists client-side.
- Sidebar items and quick search share one source, `src/components/app/nav.js` — add a page there when adding a route.
- Shared UI building blocks (Panel, StatCard, AttendanceMeter, NativeSelect, ConfirmDialog) live in `src/components/app/primitives.jsx`; reuse them instead of ad hoc styling.
