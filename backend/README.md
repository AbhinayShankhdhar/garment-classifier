# Garment Classifier — Backend

Upload a photo of a garment and get back how likely it is to be a shirt, pant, jacket, etc.
Built with Node.js + Express. The AI part is done by Google's Gemini API (free tier).

## Setup

```bash
cd backend
npm install
cp .env.example .env      # then put your Gemini API key in .env
npm run dev               # restarts automatically when you edit code
```

Get a free API key at <https://aistudio.google.com> → **Get API key**.

## API

### `GET /api/health`
Returns `{ "status": "ok" }`. Used by Render to check the server is alive.

### `POST /api/classify`
Send the image as `multipart/form-data` in a field named **`image`** (PNG, JPG or WEBP, max 5 MB).

```bash
curl -F "image=@shirt.jpg" http://localhost:5000/api/classify
```

Response:

```json
{
  "detected": [
    { "label": "shirt", "percentage": 95 },
    { "label": "pant", "percentage": 92 }
  ],
  "prediction": "shirt",
  "confidence": 95,
  "results": [
    { "label": "shirt", "percentage": 95 },
    { "label": "pant", "percentage": 92 },
    { "label": "t-shirt", "percentage": 4 }
  ]
}
```

Multi-label: each garment type gets its own score from 0 to 100, so the scores don't add up to 100.
`detected` lists every garment scoring 50% or more.


Errors always look like `{ "error": "message" }`:

| Status | When |
|---|---|
| 400 | No image, or not a PNG/JPG/WEBP |
| 429 | Gemini free-tier limit reached, wait and retry |
| 413 | Image bigger than 5 MB |
| 502 / 504 | Gemini API failed or timed out |

## Project structure

```
src/
  index.js              starts the server
  app.js                Express setup, CORS, routes, error handling
  routes/classify.js    the upload endpoint
  services/gemini.js    talks to the Gemini API
  config/garments.js    list of garment types (add new ones here)
```

## Deploying on Render

1. New → **Web Service** → connect your GitHub repo.
2. **Root Directory:** `backend` · **Build:** `npm install` · **Start:** `npm start`
3. Environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash`, and `FRONTEND_URL` = your Vercel URL.
4. Health check path: `/api/health`
