# Smart Attendance Frontend

A role-based web application for the Smart Attendance System. It provides dedicated workspaces for administrators, teachers, and students, covering academic administration, attendance sessions, face-based attendance check-in, attendance history, and reporting.

**Repository:** https://github.com/nagendrakalivarapu/attendance-frontend

> This repository contains the React frontend. It communicates with the Spring Boot backend. Face recognition and attendance business logic are handled by backend services; the browser captures and submits the required image but does not run the face-recognition model.

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Run locally](#run-locally)
- [Application routes](#application-routes)
- [Authentication](#authentication)
- [API integration](#api-integration)
- [Face attendance workflow](#face-attendance-workflow)
- [Testing and code quality](#testing-and-code-quality)
- [Production build and deployment](#production-build-and-deployment)
- [Troubleshooting](#troubleshooting)
- [Security notes](#security-notes)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

The Smart Attendance frontend is built with React and Vite. TanStack Router provides file-based navigation, while TanStack Query manages server state, caching, and asynchronous updates.

The application supports three roles:

| Role | Main responsibilities |
|---|---|
| **Administrator** | Manage students, teachers, administrators, courses, and enrollments; view attendance reports, low-attendance records, session history, and email reports |
| **Teacher** | View assigned courses and enrolled students; open and close attendance sessions; review attendance history |
| **Student** | View a personal dashboard, check in to an open attendance session using the camera, and review attendance history |

The root route redirects to the login page. After authentication, users are directed to the home page associated with their role.

## Features

### Administrator
- Dashboard and attendance overview.
- Student management, including student face-image registration.
- Teacher and administrator management.
- Course and enrollment management.
- Attendance reports and low-attendance analysis.
- Attendance session history.
- Attendance email report workflow.

### Teacher
- View assigned courses and enrolled students.
- Check whether a course has an open attendance session.
- Start and close attendance sessions.
- Review attendance history.

### Student
- Personal dashboard.
- View open attendance sessions.
- Start the browser camera and capture an image.
- Submit a face-based attendance request for an open session.
- View attendance history.

### Shared
- Role-aware navigation and protected application layouts.
- Reusable forms, tables, dialogs, and notifications.
- Centralized API request and error handling.
- Configurable Spring Boot API address.
- Responsive layouts and data loading/error states.

Camera access requires browser permission. Deployed sites should use HTTPS; modern browsers generally allow camera access on localhost during development.

## Architecture

```mermaid
flowchart TD
    U[Administrator / Teacher / Student]
    FE[React + Vite Frontend]
    AUTH[Authentication Context and Route Guards]
    API[Central API Client]
    BE[Spring Boot REST API]
    FACE[Backend Face Recognition]
    DB[(Database)]

    U --> FE
    FE --> AUTH
    AUTH --> API
    API -->|HTTP / JWT bearer| BE
    BE --> DB
    BE --> FACE
```

**Frontend responsibilities**
1. Render role-specific pages and navigation.
2. Collect credentials, OTP values, form data, and camera images.
3. Store the authenticated session in browser local storage.
4. Attach the bearer token to API requests.
5. Fetch and update server data.
6. Display validation, loading, success, and error feedback.

**Backend responsibilities**

The Spring Boot backend is the source of truth for authentication, authorization, attendance rules, persistence, and face-recognition processing. Backend authorization must protect every operation regardless of what the frontend displays.

## Technology stack

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| Vite 8 | Development server and production bundler |
| JavaScript ES modules | Application code |
| TanStack Router | File-based routing |
| TanStack Query 5 | Server-state management |
| Tailwind CSS 4 | Styling |
| Radix UI | Accessible UI primitives |
| React Hook Form | Form handling |
| Zod | Schema validation |
| Recharts | Charts and reporting |
| Lucide React | Icons |
| Sonner | Toast notifications |
| date-fns | Date utilities |
| Vitest 4 | Tests |
| Testing Library | Component testing |
| ESLint 9 | Linting |
| Prettier 3 | Formatting |

The exact dependency versions and commands are maintained in `package.json`.

## Project structure

The main source layout is:

```text
attendance-frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── app/            # Application shell and domain components
│   │   └── ui/             # Reusable UI primitives
│   ├── hooks/              # Shared React hooks
│   ├── lib/
│   │   ├── api.js          # Central HTTP client and API errors
│   │   ├── auth.jsx        # Authentication context and session flow
│   │   ├── format.js       # Formatting helpers
│   │   ├── server-config.js# API base URL configuration
│   │   └── utils.js        # Shared utilities
│   ├── routes/             # File-based route components
│   ├── test/               # Tests and test setup
│   ├── main.jsx
│   ├── router.jsx
│   ├── routeTree.gen.js    # Generated route tree
│   └── styles.css
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── vitest.config.js
```

Important notes:
- `src/lib/api.js` centralizes HTTP requests, bearer-token attachment, response parsing, and API errors.
- `src/lib/auth.jsx` manages login, OTP verification, session restoration, and logout.
- `src/lib/server-config.js` resolves and validates the Spring Boot API address.
- `src/components/app/nav.js` defines navigation items by role.
- `src/routeTree.gen.js` is generated by TanStack Router. Do not edit it manually.

## Prerequisites

- Git.
- Node.js compatible with the installed Vite 8 release.
- npm.
- A running Spring Boot backend for authenticated application features.

Check your installed tools:

```bash
node --version
npm --version
git --version
```

## Installation

Clone the repository and enter its directory:

```bash
git clone https://github.com/nagendrakalivarapu/attendance-frontend.git
cd attendance-frontend
```

Install the exact dependency versions from the lockfile:

```bash
npm ci
```

For ordinary dependency installation or updates, use `npm install`.

## Configuration

The frontend uses one Vite environment variable for the Spring Boot API base URL.

Create `.env.local` in the repository root:

```env
VITE_API_URL=http://localhost:8080/api
```

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/api` | Spring Boot API base URL |

Vite variables are bundled into client-side code. Do not put database credentials, JWT signing secrets, SMTP passwords, API keys, or other private secrets in `VITE_*` variables.

### Runtime server settings

The login screen provides a **Server settings** dialog for configuring the attendance server address. A saved value is stored in browser local storage under:

```text
sa.apiBaseUrl
```

The application accepts HTTPS URLs for remote servers and HTTP only for local development hosts (`localhost`, `127.0.0.1`, or `::1`). Invalid saved URLs are discarded. Resetting the setting returns to the environment-defined default.

The old separate face-service URL setting is removed by the current configuration implementation. Face recognition is integrated through the backend rather than configured as a separate browser-facing service.

## Run locally

Start the Vite development server:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

The Vite development server listens on `0.0.0.0` and uses port `5173` with strict port checking.

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files with Prettier |
| `npm test` | Run Vitest once |
| `npm run test:watch` | Run Vitest in watch mode |

## Application routes

TanStack Router uses file-based routing. Route components are in `src/routes/`; the route tree is generated automatically.

### Public
| URL | Purpose |
|---|---|
| `/` | Redirects to login |
| `/login` | Login and OTP verification |

### Administrator
| URL | Purpose |
|---|---|
| `/admin` | Dashboard |
| `/admin/students` | Student management |
| `/admin/teachers` | Teacher management |
| `/admin/admins` | Administrator management |
| `/admin/courses` | Course management |
| `/admin/enrollments` | Enrollment management |
| `/admin/attendance` | Attendance reports |
| `/admin/attendance/low` | Low-attendance report |
| `/admin/attendance/history` | Attendance session history |
| `/admin/attendance/email` | Attendance email reports |

### Teacher
| URL | Purpose |
|---|---|
| `/teacher` | Assigned courses and session controls |
| `/teacher/history` | Attendance history |

### Student
| URL | Purpose |
|---|---|
| `/student` | Student dashboard |
| `/student/attendance` | Face-based attendance |
| `/student/attendance-history` | Attendance history |

The navigation configuration is in `src/components/app/nav.js`. Additional route conventions are documented in `src/routes/README.md`. Dynamic route segments use TanStack Router's `$` convention. Do not edit the generated route tree by hand.

## Authentication

Authentication is managed by `AuthProvider` in `src/lib/auth.jsx`.

### Login flow
1. The user submits an email address and password.
2. The frontend sends the credentials to `POST /auth/login`.
3. When the backend response has `requiresOtp: true`, the frontend presents the OTP verification step.
4. Student login can return a JWT immediately.
5. Admin and teacher sessions are stored after successful OTP verification through `POST /auth/verify-otp`.
6. The user is directed to the page for their role.

The frontend also exposes OTP resend through `POST /auth/resend-otp`.

### Role destinations

| Role | Home |
|---|---|
| `ADMIN` | `/admin` |
| `TEACHER` | `/teacher` |
| `STUDENT` | `/student` |

### Session handling

The current implementation stores:
- JWT in local storage under `token`.
- Basic user information in local storage under `user`.

On startup, the authentication provider validates the stored JWT by calling `GET /auth/me`. If the token is invalid, expired, or revoked, the local session is cleared.

Logout calls `POST /auth/logout` and clears the local browser session even if the network request fails.

> Local storage is accessible to JavaScript running on the page. Protect the application against cross-site scripting (XSS), use HTTPS, and review the token/session approach before production deployment.

## API integration

Application HTTP calls are centralized in `src/lib/api.js`.

The API helper exposes:

```javascript
api.get(path, params)
api.post(path, body)
api.put(path, body, params)
api.patch(path, body, params)
api.delete(path)
```

The helper:
1. Resolves the configured API base URL.
2. Sets the `Accept: application/json` header.
3. Attaches `Authorization: Bearer <token>` when a JWT is stored.
4. JSON-serializes ordinary request bodies.
5. Passes `FormData` through without setting its multipart boundary manually.
6. Parses response bodies and raises an `ApiError` for failed requests.

Example:

```javascript
import { api } from "@/lib/api";

const student = await api.get("/student/me");
const openSessions = await api.get("/attendance-sessions/my-open");
```

Because the base URL already includes `/api`, application paths are passed without repeating that prefix.

## Face attendance workflow

The student attendance page is implemented in `src/routes/student.attendance.jsx`.

The frontend workflow is:
1. Retrieve the authenticated student's profile from `/student/me`.
2. Retrieve open attendance sessions from `/attendance-sessions/my-open`.
3. Request camera access from the browser.
4. Capture a frame from the camera.
5. Submit the image as multipart form data to the Spring Boot attendance endpoint for the selected session.
6. Display the result and refresh the relevant attendance data.

The image is submitted under the multipart field name `image`. Face detection, face matching, attendance validation, and persistence are backend responsibilities. The frontend does not embed or execute the recognition model.

The administrator student-management workflow also provides an image upload for student face registration. The backend remains responsible for validating the image and enforcing authorization and registration rules.

## Testing and code quality

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run linting:

```bash
npm run lint
```

Format the project:

```bash
npm run format
```

The Vitest configuration uses the `jsdom` environment and the test setup in `src/test/setup.js`. Existing tests include route behavior and attendance rule coverage.

Create a production build:

```bash
npm run build
```

Build output is written to `dist/`.

## Production build and deployment

Set the production API URL before building:

```env
VITE_API_URL=https://your-backend-domain.example/api
```

Then build:

```bash
npm ci
npm run build
```

Deploy the contents of `dist/` to a static hosting provider or web server.

### Single-page application routing

Configure the hosting provider to serve `index.html` as the fallback for frontend routes. This is necessary so refreshing a client-side URL such as `/student/attendance` does not return a server-side 404.

### Backend and browser configuration

- Ensure the deployed Spring Boot API is reachable from the browser.
- Configure backend CORS to allow the deployed frontend origin.
- Use HTTPS for public frontend and backend addresses.
- Configure backend-side face-recognition dependencies and service settings on the server, not in browser environment variables.
- Serve the frontend over HTTPS so browsers permit camera access.

## Troubleshooting

### Cannot connect to the attendance server
- Confirm Spring Boot is running.
- Check `VITE_API_URL` or the saved **Server settings** value.
- Confirm the API address is reachable from the browser.
- Check that backend CORS allows the frontend origin.
- Restart Vite after changing environment variables.

### Login redirects back to the login page
The frontend verifies the token with `GET /auth/me`. Check that the backend returns the expected token and user role, that the token is valid, and that the browser can reach the API.

### OTP verification fails
Check the backend OTP response and email delivery configuration. Confirm that the OTP value is entered correctly and has not expired.

### Camera does not start
- Allow camera permission in browser settings.
- Use HTTPS in production or localhost in development.
- Check that the camera is available and not being used exclusively by another application.
- Reload the page after changing camera permissions.

### No open attendance sessions appear
The student page requests `/attendance-sessions/my-open`. Confirm that a teacher has opened a session and that the student is enrolled and authorized to access it.

### Refreshing a deployed route returns 404
Configure the hosting provider's SPA rewrite/fallback so unknown frontend paths serve `index.html`.

## Security notes

- Frontend route guards are a user-interface feature, not a security boundary. Enforce authentication, roles, ownership, and attendance rules in the backend.
- Never put private credentials or secrets in `VITE_*` variables.
- Use HTTPS for deployed application traffic.
- The current frontend stores the JWT in local storage; review the XSS threat model and session strategy before production use.
- Do not trust student identifiers or other authorization-sensitive values supplied by the browser without backend validation.
- Handle biometric images as sensitive data. Obtain appropriate consent and define retention, access, and deletion policies.
- Do not commit camera captures, student photos, credentials, local environment files, or other personal information.

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Implement the change.
4. Run linting, tests, and a production build.
5. Open a pull request with a clear description.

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

Do not edit `src/routeTree.gen.js` manually; it is generated by TanStack Router.

## License

No license file was present in the repository files inspected for this README. Unless a license is added, the repository's code is not explicitly granted an open-source license.
