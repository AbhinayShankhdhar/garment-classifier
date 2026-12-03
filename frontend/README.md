# Garment Classifier — Frontend

React + Vite page where you upload a garment photo and see the predicted type with percentages.
It talks to the backend in `../backend`.

## Run locally

```bash
cd frontend
npm install
copy .env.example .env     # on Mac/Linux: cp .env.example .env
npm run dev
```

Open http://localhost:5173. The backend must be running too (`npm run dev` inside `backend`).

## Settings

| Variable | What it is |
|---|---|
| `VITE_API_URL` | Backend URL. `http://localhost:5000` locally, your Render URL when deployed. |

## Deploy on Vercel

1. New Project → import the GitHub repo.
2. **Root Directory:** `frontend` (Vercel detects Vite automatically).
3. Environment variable: `VITE_API_URL` = your Render URL.
4. Deploy, then put your Vercel URL in the backend's `FRONTEND_URL` on Render.

## Files

```
src/
  main.jsx                 starts React
  App.jsx                  page layout and state (file, loading, result, error)
  api.js                   calls the backend
  components/UploadBox.jsx drag-and-drop / click to upload, with preview
  components/Results.jsx   prediction + percentage bars
  index.css                styles
```
