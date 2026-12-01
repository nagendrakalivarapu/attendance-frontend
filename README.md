# Smart Attendance Frontend

A role-based web application for the Smart Attendance System. This frontend provides separate workspaces for administrators, teachers, and students, including academic administration, live attendance sessions, face-based student check-in, attendance history, and reporting.

**Repository:** https://github.com/nagendrakalivarapu/attendance-frontend

> This repository contains the React frontend only. It communicates with the Spring Boot backend and uses the configured face-recognition service for its health indicator and server configuration. Authentication, authorization, attendance persistence, and face recognition processing are handled by backend services.

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment configuration](#environment-configuration)
- [Run the application](#run-the-application)
- [Application routes](#application-routes)
- [Authentication and session handling](#authentication-and-session-handling)
- [API integration](#api-integration)
- [Face-recognition attendance UI](#face-recognition-attendance-ui)
- [UI component organization](#ui-component-organization)
- [Testing and code quality](#testing-and-code-quality)
- [Production build and deployment](#production-build-and-deployment)
- [Troubleshooting](#troubleshooting)
- [Security notes](#security-notes)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

The Smart Attendance frontend is built with React and Vite. It uses TanStack Router for file-based navigation and TanStack Query for server-state fetching, caching, mutation, and refresh behavior.

The interface supports three roles:

- **Administrator:** people management, courses, enrollments, attendance reports, low-attendance analysis, session history, and attendance email reporting.
- **Teacher:** assigned courses, enrolled students, opening and closing attendance sessions, and attendance history.
- **Student:** a personal dashboard, open attendance sessions, camera-based face check-in, and attendance history.

The root route redirects to the sign-in page. After successful authentication, the application directs users to the appropriate workspace based on their role.

---

## Features

### Administrator workspace

- Overview dashboard and high-level attendance information.
- Student listing, search, creation, editing, and deletion.
- Student face registration from an image upload.
- Teacher management.
- Administrator management.
- Course management.
- Student enrollment management and status updates.
- Attendance reporting by course.
- Attendance threshold selection for report analysis.
- Low-attendance view.
- Attendance session history.
- Attendance email report preview and sending.

The UI exposes face registration from the student management view. The backend controls who may perform the operation and whether a registered face may be replaced.

### Teacher workspace

- View assigned courses.
- View students enrolled in each course.
- View whether a course has an open attendance session.
- Start attendance sessions.
- Close open attendance sessions.
- Review teacher attendance history.

### Student workspace

- View a personal dashboard.
- View available open attendance sessions.
- Start the browser camera.
- Capture a frame from the camera.
- Submit the captured image for face-based attendance.
- View attendance history.

Camera access requires browser permission and a secure context (HTTPS in production; localhost is generally treated as a secure development context by modern browsers).

### Shared application features

- Role-aware navigation and protected workspace layouts.
- Reusable forms, tables, dialogs, notifications, and status displays.
- Centralized API error handling.
- Configurable backend and face-service addresses.
- Responsive navigation and layouts.
- Loading, empty, and error states for data-driven pages.

---

## Architecture

```mermaid
flowchart TD
    USER[Administrator / Teacher / Student]
    WEB[React + Vite Frontend]
    AUTH[Auth Context and Route Guards]
    API[Central API Client]
    BE[Spring Boot REST Backend]
    FR[Face Recognition Service]
    DB[(MySQL - managed by backend)]

    USER --> WEB
    WEB --> AUTH
    AUTH --> API
    API -->|REST / JWT bearer| BE
    BE --> DB
    BE --> FR
    WEB -.->|Health check only| FR
```

### Frontend responsibilities

1. Render the user interface and role-based navigation.
2. Collect credentials, OTP values, form data, and camera images.
3. Store the returned authentication token and basic user identity in browser local storage.
4. Attach the bearer token to backend API requests.
5. Fetch and cache server data with TanStack Query.
6. Display operation results and API errors.
7. Allow the browser to configure the backend and face-service base URLs.

### Backend responsibilities

The Spring Boot backend remains the source of truth for authorization and business rules. It validates JWTs, checks roles, validates attendance requests, talks to MySQL, and calls the face-recognition service where necessary.

### Face service responsibilities

The separate face service performs face recognition processing. The frontend's direct face-service request in the shared API helper is a health check; protected face operations should be initiated through the backend's authenticated application endpoints.

---

## Technology stack

| Technology | Purpose |
|---|---|
| React 19 | Component-based UI |
| Vite 8 | Development server and production bundler |
| JavaScript ES modules | Application code |
| TanStack Router | File-based routing |
| TanStack Query 5 | Server-state management and caching |
| Tailwind CSS 4 | Utility-first styling |
| Radix UI | Accessible UI primitives |
| React Hook Form | Form handling |
| Zod | Schema validation |
| Recharts | Charts and visual reporting |
| Lucide React | Icons |
| Sonner | Toast notifications |
| date-fns | Date formatting and utilities |
| Vitest 4 | Unit and component testing |
| Testing Library | React component testing |
| ESLint 9 | Linting |
| Prettier 3 | Formatting |

Package versions and scripts are defined in `package.json`.

---

## Project structure

```text
attendance-frontend/
├── public/
│   ├── favicon.ico
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── app/
│   │   │   ├── app-shell.jsx
│   │   │   ├── attendance-nav.jsx
│   │   │   ├── brand.jsx
│   │   │   ├── nav.js
│   │   │   ├── primitives.jsx
│   │   │   ├── server-settings.jsx
│   │   │   ├── student-form.jsx
│   │   │   └── teacher-history.jsx
│   │   └── ui/
│   ├── hooks/
│   │   └── use-mobile.jsx
│   ├── lib/
│   │   ├── api.js
│   │   ├── auth.jsx
│   │   ├── format.js
│   │   ├── seo.js
│   │   ├── server-config.js
│   │   └── utils.js
│   ├── routes/
│   │   ├── __root.jsx
│   │   ├── login.jsx
│   │   ├── admin.*
│   │   ├── student.*
│   │   └── teacher.*
│   ├── test/
│   ├── main.jsx
│   ├── router.jsx
│   ├── routeTree.gen.js
│   └── styles.css
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── vitest.config.js
└── bun.lock
```

### Important directories and files

- `src/components/app/`: application shell, navigation, shared application primitives, server settings, and domain-specific reusable components.
- `src/components/ui/`: reusable interface primitives such as buttons, dialogs, inputs, tables, sidebars, tooltips, and alerts.
- `src/hooks/`: shared React hooks.
- `src/lib/api.js`: central API request helper, JWT attachment, response parsing, and error handling.
- `src/lib/auth.jsx`: authentication context, login/OTP flow, session restoration, and logout.
- `src/lib/server-config.js`: default and user-configurable backend and face-service addresses.
- `src/routes/`: file-based application routes.
- `src/routeTree.gen.js`: generated TanStack Router route tree. Do not edit this file manually.
- `src/router.jsx`: router creation and TanStack Query client setup.
- `src/test/`: frontend test files and test setup.
- `vite.config.js`: Vite plugins, source alias, and dev server settings.
- `vitest.config.js`: test environment and setup.

---

## Prerequisites

Install:

| Requirement | Version / notes |
|---|---|
| Node.js | Version compatible with Vite 8 |
| npm | Included with Node.js |
| Git | To clone the repository |
| Backend | Running Spring Boot API |
| Face service | Running service when face health checks and face attendance are needed |

Check installed versions:

```bash
node --version
npm --version
git --version
```

Use the lockfile and `npm ci` for reproducible installs in CI and clean environments.

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/nagendrakalivarapu/attendance-frontend.git
cd attendance-frontend
```

### 2. Install dependencies

For a clean install based on `package-lock.json`:

```bash
npm ci
```

Or install/update dependencies using:

```bash
npm install
```

---

## Environment configuration

The frontend reads two Vite environment variables.

Create a file named `.env.local` in the repository root:

```env
VITE_API_URL=http://localhost:8080/api
VITE_FACE_API_URL=http://127.0.0.1:8000
```

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/api` | Spring Boot API base URL |
| `VITE_FACE_API_URL` | `http://127.0.0.1:8000` | Face-recognition service base URL |

These values are public client-side configuration; do not place API keys, database credentials, JWT signing secrets, SMTP passwords, or other private secrets in Vite variables. Variables prefixed with `VITE_` are included in the browser build.

### Runtime server settings

The sign-in screen provides a **Server settings** dialog. It allows a user to configure:

- Attendance server address.
- Face recognition address.

Saved addresses are stored in browser local storage using the keys:

- `sa.apiBaseUrl`
- `sa.faceApiBaseUrl`

The application validates saved URLs. HTTPS is accepted for remote servers; HTTP is allowed only for `localhost`, `127.0.0.1`, and `::1`. Invalid saved addresses are discarded.

Use the reset option in the dialog to return to the environment-defined defaults.

---

## Run the application

Start the Vite development server:

```bash
npm run dev
```

Vite is configured to bind to:

```text
http://localhost:5173
```

The development server uses port `5173` with strict port checking and listens on `0.0.0.0`, which makes it reachable from other devices on the local network when firewall and network settings allow it.

Open the application in a browser:

```text
http://localhost:5173
```

The root path `/` redirects to `/login`.

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Generate production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files using Prettier |
| `npm test` | Run Vitest tests once |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Application routes

TanStack Router uses file-based routing. Route files live in `src/routes/`, and the generated route tree is maintained by the TanStack Router Vite plugin.

### Public route

| URL | Purpose |
|---|---|
| `/` | Redirects to login |
| `/login` | Login and OTP verification |

### Administrator routes

| URL | Purpose |
|---|---|
| `/admin` | Administrator dashboard |
| `/admin/admins` | Administrator management |
| `/admin/attendance` | Attendance reports |
| `/admin/attendance/low` | Low-attendance report |
| `/admin/attendance/history` | Attendance session history |
| `/admin/attendance/email` | Attendance email reports |
| `/admin/courses` | Course management |
| `/admin/enrollments` | Enrollment management |
| `/admin/students` | Student management and face registration |
| `/admin/students/add` | Add student |
| `/admin/students/edit/:id` | Edit student |
| `/admin/teachers` | Teacher management |

### Teacher routes

| URL | Purpose |
|---|---|
| `/teacher` | Assigned courses and live session controls |
| `/teacher/history` | Attendance session history |

### Student routes

| URL | Purpose |
|---|---|
| `/student` | Student dashboard |
| `/student/attendance` | Camera-based face attendance |
| `/student/attendance-history` | Attendance history |

The route file names use TanStack Router's file-based conventions. Refer to `src/routes/README.md` for route naming details. Some dynamic file routes use the `$` parameter convention.

---

## Authentication and session handling

Authentication state is managed by `AuthProvider` in `src/lib/auth.jsx`.

### Login

1. The user submits email and password.
2. The frontend calls `POST /auth/login` through the central API client.
3. If the response indicates `requiresOtp: true`, the frontend displays the OTP verification step.
4. Student login responses that include a JWT are stored immediately.
5. Successful OTP verification stores the returned JWT and user identity.
6. The user is navigated to the workspace associated with their role.

### Role-based destinations

| Role | Home route |
|---|---|
| `ADMIN` | `/admin` |
| `TEACHER` | `/teacher` |
| `STUDENT` | `/student` |

### Session storage

The frontend stores:

- JWT under local storage key `token`.
- Basic user information under local storage key `user`.

On application startup, the authentication provider checks for a saved token and calls `GET /auth/me` to validate it with Spring Boot. If the token is invalid, expired, or revoked, the local session is cleared.

Logout calls `POST /auth/logout` and then clears the local browser session even if the network request fails.

> Local storage is accessible to JavaScript running on the page. Protect the application against cross-site scripting (XSS), use HTTPS, and review token storage/session design before production use.

---

## API integration

The frontend centralizes application HTTP calls in `src/lib/api.js`.

### API helper

The `api` object exposes:

```javascript
api.get(path, params)
api.post(path, body)
api.put(path, body, params)
api.patch(path, body, params)
api.delete(path)
```

The helper:

1. Resolves the configured API base URL.
2. Adds the `Accept: application/json` header.
3. Reads the stored JWT and attaches `Authorization: Bearer <token>`.
4. Serializes ordinary request bodies as JSON.
5. Passes `FormData` through without manually setting its multipart boundary.
6. Parses JSON or text responses.
7. Throws an `ApiError` for failed HTTP responses or network errors.

Example:

```javascript
import { api } from "@/lib/api";

// Retrieve the authenticated student's profile.
const student = await api.get("/student/me");

// Retrieve open attendance sessions.
const sessions = await api.get("/attendance-sessions/my-open");
```

The base URL already includes `/api`, so application calls use paths such as `/auth/login`, `/student/me`, and `/attendance-sessions/my-open`.

### Face service health check

The helper `checkFaceHealth()` sends a GET request to:

```text
<FACE_SERVICE_BASE_URL>/face/health
```

It returns a boolean indicating whether the health request succeeded. This is a health check, not a face-recognition operation.

### Profile image URLs

`getUploadsBaseUrl()` derives the uploads origin from the configured backend API origin and appends `/uploads`. The backend serves profile pictures under `/uploads/profile-pictures/**`.

---

## Face-recognition attendance UI

The student attendance page is implemented in `src/routes/student.attendance.jsx`.

Its frontend workflow is:

1. Fetch the authenticated student's profile from `/student/me`.
2. Fetch the student's open attendance sessions from `/attendance-sessions/my-open`.
3. Request camera access from the browser.
4. Wait for a usable video frame.
5. Capture an image from the camera into a canvas.
6. Submit the image to the backend attendance endpoint for the selected session.
7. Display success or error feedback and refresh relevant attendance data.

The student UI sends attendance requests through the Spring Boot API. It does not contain the face-recognition model or its biometric matching logic.

The administrator student page supports image upload for face registration using the backend route:

```http
POST /api/student/{id}/face
Content-Type: multipart/form-data
```

The UI sends the file as a multipart field named `image`. The current student page validates that the selected file is an image and applies a frontend file-size limit. The backend and face service apply their own validation too; server-side checks remain authoritative.

---

## UI component organization

The UI is organized around shared application components and reusable primitives.

### Application components

Examples include:

- `AppShell`: shared authenticated application layout.
- `NAV`: role-specific navigation configuration.
- `ServerSettings`: server URL configuration dialog.
- `StudentForm`: reusable student form.
- `TeacherHistoryTable`: teacher session history view.
- `primitives.jsx`: shared page layouts, panels, cards, fields, tables, alerts, skeletons, and confirmation helpers.

### UI primitives

The `src/components/ui/` directory contains reusable components such as:

- Buttons and badges.
- Inputs and text areas.
- Dialogs and alert dialogs.
- Dropdown menus.
- OTP input.
- Sidebars and sheets.
- Tables.
- Tooltips.
- Loading skeletons.
- Toast notification integration.

Tailwind CSS provides styling, while Radix UI provides accessible interaction primitives for many components.

---

## Testing and code quality

### Run tests

```bash
npm test
```

Run tests continuously while developing:

```bash
npm run test:watch
```

The Vitest configuration uses the `jsdom` environment and loads `src/test/setup.js`. Current test files include:

- `src/test/app-routing.test.jsx`
- `src/test/attendance-rules.test.js`

### Lint

```bash
npm run lint
```

### Format

```bash
npm run format
```

### Production build

```bash
npm run build
```

The build output is generated in `dist/`.

---

## Production build and deployment

### Build

Configure the production API addresses before building:

```env
VITE_API_URL=https://your-backend-domain.example/api
VITE_FACE_API_URL=https://your-face-service-domain.example
```

Then run:

```bash
npm ci
npm run build
```

Deploy the contents of `dist/` to a static web host or web server.

### Single-page application routing

Because TanStack Router handles client-side routes, configure the production web server to serve `index.html` as the fallback for application routes. Without this fallback, directly loading or refreshing a path such as `/student/attendance` may return a server-side 404.

### Backend and CORS

- Set the Spring Boot `FRONTEND_URL` to the exact deployed frontend origin.
- Ensure the API is reachable from the user's browser.
- Use HTTPS for both public-facing application endpoints and remote service addresses.
- The backend must be configured with the correct face-service URL and shared API key.
- Do not place private service credentials in frontend environment variables.

### Browser camera

Production face attendance uses browser camera APIs. Serve the frontend through HTTPS so browsers permit camera access, and ensure users grant camera permission.

---

## Troubleshooting

### Cannot connect to attendance server

The frontend displays a connection error when the browser cannot reach the configured Spring Boot API.

Check:

1. Spring Boot is running.
2. `VITE_API_URL` or the saved attendance server address is correct.
3. The API responds at the expected host and port.
4. Spring Boot CORS allows the frontend origin.
5. The frontend browser is using the right environment configuration.

After changing Vite environment variables, restart the development server.

### Login succeeds but the user is redirected to login again

The frontend verifies a saved token with `GET /auth/me`. Check whether:

- The token was returned by the backend.
- The browser can access the backend.
- The token has expired or been revoked.
- The backend is using the expected JWT secret and database.

### OTP verification does not complete

Check that the backend returns the expected OTP response and that its SMTP configuration is functional. The frontend requires a six-digit OTP value.

### Camera does not start

- Allow camera permission in browser settings.
- Use HTTPS in production or localhost during development.
- Confirm that another application is not exclusively using the camera.
- Check whether the selected camera is available.
- Reload the page after changing permissions.

### No open attendance sessions appear

The student page retrieves `/attendance-sessions/my-open`. Confirm that a teacher has opened a session, that the student is enrolled in the course, and that the backend returns an accessible session.

### Face service health is unavailable

Check the value of `VITE_FACE_API_URL`, the service status, browser network access, and the face service health route `/face/health`. The health request is made by the browser, so the face service must allow the browser origin through its CORS configuration where applicable.

### Direct URL refresh returns 404 after deployment

Configure the hosting platform's SPA rewrite/fallback so unknown frontend routes serve `index.html`.

---

## Security notes

- Frontend route visibility is not a security boundary. The backend must enforce all authentication, authorization, and ownership checks.
- Do not include private secrets in `VITE_*` variables; they are bundled into browser code.
- Use HTTPS for deployed frontend and backend services.
- JWTs are stored in local storage in the current implementation. Review the XSS threat model and token/session strategy for production.
- Never trust a student identifier supplied by the browser without checking it against the authenticated identity on the backend.
- Do not send biometric images to untrusted third-party services.
- Obtain appropriate consent and define retention and deletion rules for biometric and attendance data.
- Avoid committing camera captures, student photos, credentials, local environment files, or other personal information.

---

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Implement the change.
4. Run linting, tests, and the production build.
5. Submit a pull request describing the change.

Example:

```bash
git checkout -b feature/my-change
npm ci
npm run lint
npm test
npm run build
git add .
git commit -m "Describe the change"
git push origin feature/my-change
```

Do not edit `src/routeTree.gen.js` by hand; it is generated by the TanStack Router plugin.

---

## License

No license file is included in the repository tree inspected for this README. Add a license if you intend to grant permission for reuse, modification, or distribution.
