# CollegeMS

College Management System with a Node/Express API and React/Vite frontend.
The frontend authenticates against the backend and displays only live API data.

## Run locally

Install dependencies with `npm install`. Configure `.env` from `.env.example`,
start MongoDB, and run `npm run dev` for the backend. In another terminal run
`npm run dev:frontend`.

The frontend opens at `/login`. The Vite development server proxies `/api` to
`API_PROXY_TARGET` (default `http://localhost:5000`). Set
`VITE_API_BASE_URL` when the API is hosted elsewhere. The backend's `CLIENT_URL`
must allow the frontend origin when using a separate API origin.

## First administrator and user accounts

There is no public signup page. Configure `.env` and start MongoDB, then run
`npm run bootstrap:admin` once from a trusted interactive terminal. Ensure
`MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` are set in `.env`;
the JWT secrets must each be at least 32 characters and kept private. The
command prompts for the first administrator's name, email, and a hidden
password; it refuses to run if an administrator already exists. The password
must be at least 12 characters and contain lowercase, uppercase, numeric, and
symbol characters.

Start the app and sign in at `/login` with that administrator account. In the
admin portal, open **User accounts** to create active accounts for students,
teachers, and other roles. New users sign in through the same `/login` page.

## Verify

```sh
npm test
npm run test:frontend
npm run build
npm run test:integration
```

`npm run test:integration` requires a reachable MongoDB instance on
`127.0.0.1:27017`. It creates a uniquely named temporary database and removes
only that test database when finished.

## Backend API status

Authentication, CSRF-protected refresh/logout, current-user profile, health, and
admin user management use live backend endpoints. The backend also provides
department, course, class-section, enrollment, and teacher-assignment APIs,
teacher attendance marking and audited corrections, exam lifecycle and mark
entry, student-only published results, finance APIs for fee structures,
invoices, student payment claims, and accountant verification, plus
staff-managed admission applications, employee profiles, leave requests, and
role-scoped management analytics for institutional and department performance.
Campus APIs cover library circulation, transport routes and seat assignments,
inventory movements, private complaints, events, and audience-targeted
announcements. The notifications API provides private in-app inboxes and
role/department-targeted messages. The documents API accepts private PDF,
JPEG/PNG, and DOCX uploads up to 10 MB per file, with authenticated downloads
and role/department-scoped access. Configure `UPLOAD_DIR` as a private local
directory outside the application directory; the default is
`../collegems-private-uploads`.
The audit API records authenticated write attempts without request bodies and
provides administrator-only, filtered access to events retained for 90 days.
The finance workflow records manual payment claims only; it does not process
payments through a gateway. These new workflows are not yet exposed in the
frontend; unsupported portal modules remain unavailable rather than displaying
fabricated records. See [INTEGRATION-REPORT.md](./INTEGRATION-REPORT.md) for
tested workflows, remaining API domains, and known limitations.
