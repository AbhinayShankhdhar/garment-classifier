// Backend URL comes from the .env file (VITE_API_URL). Falls back to the local backend.
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

/**
 * Sends the image to our backend and returns
 * { prediction, confidence, results: [{ label, percentage }] }
 */
export async function classifyImage(file) {
  const formData = new FormData();
  formData.append("image", file); // field name must match the backend: upload.single("image")

  let response;
  try {
    response = await fetch(`${API_URL}/api/classify`, { method: "POST", body: formData });
  } catch {
    throw new Error("Could not reach the server. Is the backend running?");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Something went wrong (status ${response.status})`);
  }
  return data;
}
