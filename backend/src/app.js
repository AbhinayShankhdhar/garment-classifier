import express from "express";
import cors from "cors";
import multer from "multer";
import classifyRouter, { MAX_SIZE_MB } from "./routes/classify.js";

const app = express();

// CORS: only let our frontend call the API (or anyone, if FRONTEND_URL is empty)
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(cors(allowedOrigins.length ? { origin: allowedOrigins } : {}));
app.use(express.json());

// Health check — Render uses this to see if the server is alive
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", classifyRouter);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Central error handler: every error ends up here and becomes a clean JSON response
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: `Image is too large. Max size is ${MAX_SIZE_MB} MB.` });
    }
    return res.status(400).json({ error: err.message });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && !err.status ? "Something went wrong" : err.message });
});

export default app;
