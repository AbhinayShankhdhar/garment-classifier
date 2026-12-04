import { useEffect, useRef, useState } from "react";
import PixelSprites from "./PixelSprites.jsx";
import "./App.css";

// Backend URL: set VITE_API_URL in Vercel (or .env) to your Render URL
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const MAX_SIZE_MB = 5;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

// Turns "t-shirt" into "T-Shirt"
const pretty = (label) =>
  label.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("-");

const today = new Date();
const MONTH = today.toLocaleString("en", { month: "short" }).toUpperCase();
const DAY = today.getDate();
const LONG_DATE = today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export default function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  // Free the preview URL when the photo changes
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function pickFile(f) {
    if (!f) return;
    setResult(null);
    setError("");
    if (!ALLOWED_TYPES.includes(f.type)) {
      setError("Please choose a PNG, JPG or WEBP image.");
      return;
    }
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`That image is over ${MAX_SIZE_MB} MB. Try a smaller one.`);
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  }

  async function classify() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await fetch(`${API_URL}/api/classify`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status})`);
      setResult(data);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Couldn't reach the server. It may be waking up, so try again in 30 seconds."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  // Garments the backend says are in the photo (falls back to the top one for an older backend)
  const detected = result
    ? result.detected ?? [{ label: result.prediction, percentage: result.confidence }]
    : [];
  const detectedLabels = new Set(detected.map((d) => d.label));

  return (
    <div className="page">
      <PixelSprites />

      <header className="nav">
        <span className="nav-logo">✦</span>
        <nav className="nav-links">
          <span className="nav-item active">▣ Classify</span>
          <span className="nav-item">◎ About</span>
        </nav>
        <span className="nav-right">Gemini 3.5 Flash</span>
      </header>

      <main className="layout">
        {/* LEFT: cover + "hosted by" */}
        <section className="left">
          <div
            className={`cover ${dragging ? "dragging" : ""} ${preview ? "has-image" : ""}`}
            onClick={() => !preview && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            {preview ? (
              <>
                <img src={preview} alt="Your garment" />
                {loading && <div className="scan" />}
              </>
            ) : (
              <div className="cover-art">
                <p className="cover-title">Drop it</p>
                <p className="cover-sub">a garment photo</p>
                <div className="cover-plus">+</div>
                <p className="cover-hint">click or drag · PNG / JPG / WEBP · 5 MB</p>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={ALLOWED_TYPES.join(",")}
              hidden
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </div>

          <p className="section-label">Powered By</p>
          <div className="host">
            <div className="host-avatar">G</div>
            <span className="host-name">Google Gemini</span>
          </div>

          <p className="section-label">Can Detect</p>
          <div className="chips">
            {["Shirt", "T-Shirt", "Pant", "Shorts", "Jacket", "Sweater", "Dress", "Skirt"].map((c) => (
              <span className="chip" key={c}>{c}</span>
            ))}
          </div>
        </section>

        {/* RIGHT: title, info rows, result card, about */}
        <section className="right">
          <h1 className="title">Garment Classifier</h1>

          <div className="info-row">
            <div className="date-box">
              <span className="date-month">{MONTH}</span>
              <span className="date-day">{DAY}</span>
            </div>
            <div>
              <p className="info-main">{LONG_DATE}</p>
              <p className="info-sub">Results in a few seconds</p>
            </div>
          </div>
          <div className="info-row">
            <div className="icon-box">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                <rect x="2" y="6" width="14" height="12" rx="3" />
                <path d="M16 10l6-3v10l-6-3z" />
              </svg>
            </div>
            <p className="info-main">Online · Free</p>
          </div>

          <div className="card">
            {!result && (
              <>
                <div className="card-face">{loading ? "◔" : preview ? "◕" : "◡"}</div>
                <p className="card-title">
                  {loading ? "Thinking..." : preview ? "Ready to classify" : "Upload a photo"}
                </p>
                <p className="card-text">
                  {loading
                    ? "Gemini is looking at your photo."
                    : preview
                    ? "Hit classify and we'll tell you what this most likely is."
                    : "Add a photo of one piece of clothing to get started."}
                </p>
              </>
            )}

            {result && (
              <div className="result">
                {detected.length === 0 ? (
                  <>
                    <p className="card-kicker">Not sure. Closest match</p>
                    <div className="winner">
                      <span className="winner-name">{pretty(result.prediction)}</span>
                      <span className="winner-pct">{Math.round(result.confidence)}%</span>
                    </div>
                  </>
                ) : detected.length === 1 ? (
                  <>
                    <p className="card-kicker">It looks like a</p>
                    <div className="winner">
                      <span className="winner-name">{pretty(detected[0].label)}</span>
                      <span className="winner-pct">{Math.round(detected[0].percentage)}%</span>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="card-kicker">Found {detected.length} garments</p>
                    <div className="winner multi">
                      {detected.map((d, i) => (
                        <span className="winner-item" key={d.label}>
                          {i > 0 && <span className="winner-plus">+</span>}
                          <span className="winner-name">{pretty(d.label)}</span>
                          <span className="winner-pct">{Math.round(d.percentage)}%</span>
                        </span>
                      ))}
                    </div>
                  </>
                )}

                <p className="bars-note">Each score is separate, so they don't add up to 100%.</p>
                <div className="bars">
                  {result.results.filter((r) => r.percentage > 0).map((r, i) => {
                    const found = detectedLabels.has(r.label);
                    return (
                      <div className="bar-row" key={r.label} style={{ animationDelay: `${i * 70}ms` }}>
                        <div className="bar-head">
                          <span>{found ? "✓ " : ""}{pretty(r.label)}</span>
                          <span className="bar-pct">{Math.round(r.percentage)}%</span>
                        </div>
                        <div className="bar">
                          <div className={`bar-fill ${found ? "top" : ""}`} style={{ "--w": `${r.percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {error && <p className="error">{error}</p>}

            <div className="actions">
              {!preview ? (
                <button className="btn primary" onClick={() => inputRef.current?.click()}>
                  Choose a photo
                </button>
              ) : (
                <>
                  <button className="btn primary" onClick={classify} disabled={loading}>
                    {loading ? <span className="spinner" /> : result ? "Classify again" : "Classify"}
                  </button>
                  <button className="btn ghost" onClick={reset} disabled={loading}>
                    New photo
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="section-label">About</p>
          <div className="about">
            <p>Upload a photo of a piece of clothing. See what it is. That's it.</p>
            <p>
              The photo goes to a Node.js + Express backend, which asks Google Gemini to classify it and
              returns a confidence score for every garment type.
            </p>
            <p>Built with React, Express and Gemini.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
