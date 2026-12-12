# Ledger frontend

A React + TypeScript single-page app for the Backend Ledger API.

## Run locally

1. From the repository root, install the frontend dependencies: `npm --prefix frontend install`.
2. Set `FRONTEND_URL=http://localhost:5173` in the backend environment (the API allows this origin by default).
3. Start the API with `npm run dev` at the repo root.
4. Start the app with `npm --prefix frontend run dev` and open the local URL Vite prints.

The UI uses the hosted API by default. To use a local API, create `frontend/.env.local` with `VITE_API_URL=http://localhost:3000`.

## Deploy

Deploy `frontend` as a static site with build command `npm run build` and publish directory `dist`. Set `VITE_API_URL` to the public API URL in the frontend hosting settings. Set `FRONTEND_URL` on the API host to the deployed frontend origin (for example, `https://your-ledger-site.example`), then redeploy the API. Multiple frontend origins may be separated by commas.

The frontend supports registration, login, password reset, editable user profiles with small uploaded profile photos, account creation, balance lookup, transfers with a reason and category, category-filtered transaction history, and downloadable PDF statements. Password reset emails use the first origin in `FRONTEND_URL`, so set it to your deployed frontend URL in production. Email delivery also requires the Gmail OAuth settings in the backend environment. A system-user login also gets a **Fund account** action for issuing initial funds to a newly created account. The backend independently verifies the system-user role for this protected endpoint. If you were already signed in before the role flag was added, sign out and back in after deploying the backend update.
