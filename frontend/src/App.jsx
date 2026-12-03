import { useEffect, useState } from "react";
import UploadBox from "./components/UploadBox.jsx";
import Results from "./components/Results.jsx";
import { classifyImage } from "./api.js";

export default function App() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false); // true when the request takes a while (server waking up)

  // Free up the preview image's memory when it changes
  useEffect(() => {
    return () => previewUrl && URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleFileSelected(newFile) {
    setFile(newFile);
    setPreviewUrl(URL.createObjectURL(newFile));
    setResult(null);
    setError("");
  }

  async function handleClassify() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    const slowTimer = setTimeout(() => setSlow(true), 6000);

    try {
      setResult(await classifyImage(file));
    } catch (err) {
      setError(err.message);
    } finally {
      clearTimeout(slowTimer);
      setLoading(false);
      setSlow(false);
    }
  }

  function handleReset() {
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError("");
  }

  return (
    <main className="page">
      <header className="header">
        <h1>Garment Classifier</h1>
        <p>Upload a photo of a piece of clothing and see what it most likely is.</p>
      </header>

      <section className="card">
        <UploadBox
          previewUrl={previewUrl}
          onFileSelected={handleFileSelected}
          onError={setError}
          disabled={loading}
        />

        <div className="actions">
          <button className="btn primary" onClick={handleClassify} disabled={!file || loading}>
            {loading ? <span className="spinner" aria-label="Loading" /> : null}
            {loading ? "Classifying…" : "Classify"}
          </button>
          {file && !loading && (
            <button className="btn secondary" onClick={handleReset}>
              Choose another
            </button>
          )}
        </div>

        {slow && (
          <p className="info">
            Still working… the free server may take up to a minute to wake up the first time.
          </p>
        )}
        {error && <p className="error">{error}</p>}
        {result && <Results result={result} />}
      </section>

      <footer className="footer">Powered by Google Gemini</footer>
    </main>
  );
}
