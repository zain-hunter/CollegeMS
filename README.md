# CollegeMS frontend

A responsive React + Vite demo workspace for the College Management System.
It includes role-specific portals, dashboards, navigation, searchable records,
forms, local sample-data editing, CSV export, light/dark themes, and
role-specific workflows such as assignment submissions and bulk attendance.

## Run locally

```sh
npm install
npm run dev
```

The demo opens at `/login`. Choose a role to explore its portal. Use the profile
menu to switch roles, and use the sidebar to navigate. Demo edits are stored in
browser local storage; use the table's overflow menu to restore a module's
starter data.

## Verify

```sh
npm test
npm run build
```

## Backend integration

The current UI uses `src/services/mockApi.js`; it does not call a live backend.
`src/services/apiClient.js` is the credentialed Axios client for the agreed
`/api/v1` API. Set `VITE_API_BASE_URL` (see `.env.example`) only after the backend
contract and authentication flow are ready, then replace the demo service
module-by-module with API services and query mutations.

The role picker and route checks are demo navigation only, not access control.
Do not use the sample records for real student or employee data. Production
authentication, authorization, refresh-token handling, and resource permissions
must be enforced by the backend.
