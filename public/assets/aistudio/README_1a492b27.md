# BriefReady

BriefReady turns raw client project requests into editable project briefs. It separates confirmed details, unclear wording, missing decisions, deliverables, and client clarification questions.

## Project structure

- `frontend/` — React, TypeScript, Vite, and Tailwind CSS
- `backend/` — Express API and request-analysis services
- `render.yaml` — one-service production deployment configuration

The Express server serves the built frontend and the API from the **same origin**. This avoids hard-coded localhost URLs, CORS setup, and separate frontend/backend deployments.

## Run locally

Requirements: Node.js 22 (or 20.19+) and npm.

Terminal 1 — build and run the frontend:

```bash
cd frontend
npm ci
npm run dev
```

Terminal 2 — run the API:

```bash
cd backend
npm ci
npm run dev
```

The Vite dev server runs at `http://localhost:3000`. The API runs at `http://localhost:5000`. The frontend uses the same-origin `/api` path by default, so for local development either configure a Vite proxy or set `VITE_API_URL=http://localhost:5000` in `frontend/.env.local`.

### Local development API setting

Create `frontend/.env.local` with:

```env
VITE_API_URL=http://localhost:5000
```

Do not commit `.env.local` or production secrets.

## Deploy (recommended: Render)

1. Push the **contents of this project folder** to a new GitHub repository. Do not upload the ZIP itself.
2. Sign in to Render and choose **New → Blueprint**.
3. Connect the GitHub repository containing `render.yaml`.
4. Review the `briefready` web service and click **Apply**.
5. Wait for the first deploy to finish. Render builds the React app, installs the API dependencies, and starts the Express server.
6. Open the service URL. Check `/api/health` if you want to verify the API is healthy.

The included `render.yaml` defines the build, start command, production environment, and health check. No API key or database is required for the current rule-based analysis implementation.

## Important deployment note

GitHub Pages hosts static files only; it cannot run this Express backend. Deploying only `frontend/dist` to GitHub Pages would make the site load but backend analysis requests would fail. Use the included Render setup to deploy the frontend and backend together. You can still keep all source code in GitHub.

## Useful commands

```bash
# Frontend
cd frontend && npm run lint && npm run build

# Backend
cd backend && npm test
```

## API

- `GET /api/health` — health check
- `GET /api/brief` — API status
- `POST /api/brief/analyze` — analyze `{ "request": "..." }`

The analyzer is currently rule-based; it does not call Gemini or another paid AI API.
