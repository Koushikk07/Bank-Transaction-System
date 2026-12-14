# Ledger frontend

A React + TypeScript single-page app for the Backend Ledger API.

## Run locally

1. From the repository root, install the frontend dependencies: `npm --prefix frontend install`.
2. Set `FRONTEND_URL=http://localhost:5173` in the backend environment (the API allows this origin by default).
3. Start the API with `npm run dev` at the repo root.
4. Start the app with `npm --prefix frontend run dev` and open the local URL Vite prints.

The UI uses the hosted API by default. To use a local API, create `frontend/.env.local` with `VITE_API_URL=http://localhost:3000`.

## Deploy on Render

The repository root contains a `render.yaml` Blueprint for the frontend Static Site. In Render, choose **New + Blueprint**, connect this repository on the `main` branch, and apply the `ledger-frontend` service. It sets the root directory to `frontend`, builds with `npm ci && npm run build`, publishes `dist`, and supplies `VITE_API_URL` for the existing Render API.

After the Static Site is created, copy its public `https://...onrender.com` URL. In the existing API Web Service, add that exact origin to `FRONTEND_URL` (keep any existing origins, separated by commas), save, and redeploy the API. The API uses this value for CORS and password-reset links. Do not add a trailing slash to the origin.

You can also create a Static Site manually with root directory `frontend`, build command `npm ci && npm run build`, publish directory `dist`, and `VITE_API_URL=https://bank-transaction-system-4qad.onrender.com`.

The frontend supports registration, login, password reset, editable user profiles with small uploaded profile photos, account creation, balance lookup, transfers with a reason and category, category-filtered transaction history, and downloadable PDF statements. Password reset emails use the first origin in `FRONTEND_URL`, so set it to your deployed frontend URL in production. Email delivery also requires the Gmail OAuth settings in the backend environment. A system-user login also gets a **Fund account** action for issuing initial funds to a newly created account. The backend independently verifies the system-user role for this protected endpoint. If you were already signed in before the role flag was added, sign out and back in after deploying the backend update.
