# CollegeMS

College Management System with a Node/Express API and a responsive React/Vite
frontend. The frontend includes role-specific demo portals, dashboards,
searchable records, local sample-data editing, CSV export, and light/dark themes.

## Run locally

```sh
npm install
npm run dev:frontend
```

The frontend opens at `/login`. Choose a demo role to explore its portal. Use the
profile menu to switch roles and the sidebar to navigate. Demo edits are stored
in browser local storage; use a table's overflow menu to restore its starter data.

Run the API separately with `npm run dev`. Configure MongoDB and secrets in a
local `.env` file using `.env.example` as a reference.

## Verify

```sh
npm test
npm run test:frontend
npm run build
```

## Backend integration

The current UI uses `src/services/mockApi.js`; it does not call the API yet.
`src/services/apiClient.js` is the credentialed Axios client. The
`VITE_API_BASE_URL` setting points to `/api/v1`; replace the mock service
module-by-module only after each endpoint and response contract is agreed.

The role picker and route checks are demo navigation only, not access control.
Do not use the sample records for real student or employee data. Production
authentication, authorization, refresh-token handling, and resource permissions
must be enforced by the backend.
