import { GARMENT_TYPES } from "../config/garments.js";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

// Custom error so the error handler can tell "the AI service failed" apart from other errors
export class AIServiceError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "AIServiceError";
    this.status = status;
  }
}

const LABELS = Object.keys(GARMENT_TYPES);

// The instructions we send to Gemini along with the photo
const PROMPT = `You are a clothing classifier. Look at the photo and estimate the probability that the main garment belongs to each of these types:

${LABELS.map((label) => `- ${label}: ${GARMENT_TYPES[label]}`).join("\n")}

Reply with ONLY a JSON object, no other text, in exactly this shape:
{"probabilities": {${LABELS.map((l) => `"${l}": <number 0-1>`).join(", ")}}}
The probabilities must add up to 1.`;

/**
 * Sends an image to Gemini and returns garment probabilities.
 * @param {Buffer} imageBuffer - raw image bytes
 * @param {string} mimeType - e.g. "image/jpeg"
 */
export async function classifyGarment(imageBuffer, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AIServiceError("GEMINI_API_KEY is not set on the server", 500);
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";

  const body = {
    contents: [
      {
        parts: [
          { text: PROMPT },
          { inline_data: { mime_type: mimeType, data: imageBuffer.toString("base64") } },
        ],
      },
    ],
  };

  let response;
  try {
    response = await fetch(`${GEMINI_BASE_URL}/${model}:generateContent`, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000), // give up after 30 seconds
    });
  } catch (err) {
    const reason = err.name === "TimeoutError" ? "timed out" : "could not be reached";
    throw new AIServiceError(`Gemini API ${reason}`, 504);
  }

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    console.error(`Gemini error ${response.status}: ${details}`);
    if (response.status === 429) {
      throw new AIServiceError("Free-tier limit reached. Wait a minute and try again.", 429);
    }
    throw new AIServiceError(`Gemini API returned status ${response.status}`, 502);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";

  return formatResult(parseProbabilities(text));
}

// Pulls the JSON out of Gemini's reply (it sometimes wraps it in ```json fences)
export function parseProbabilities(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new AIServiceError("Gemini did not return a result", 502);

  let parsed;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    throw new AIServiceError("Gemini returned a result we could not read", 502);
  }
  return parsed.probabilities || parsed;
}

// Keeps only our labels, fixes bad numbers, makes them add up to 100%, sorts highest first
export function formatResult(rawProbabilities) {
  const values = LABELS.map((label) => {
    const p = Number(rawProbabilities?.[label]);
    return Number.isFinite(p) && p > 0 ? p : 0;
  });

  const total = values.reduce((sum, p) => sum + p, 0);
  if (total === 0) throw new AIServiceError("Gemini returned no usable probabilities", 502);

  const results = LABELS.map((label, i) => ({
    label,
    percentage: Math.round((values[i] / total) * 1000) / 10,
  })).sort((a, b) => b.percentage - a.percentage);

  return {
    prediction: results[0].label,
    confidence: results[0].percentage,
    results,
  };
}
