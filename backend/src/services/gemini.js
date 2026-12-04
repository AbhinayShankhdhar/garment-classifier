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

// A garment counts as "detected" if its score is at least this (0.5 = 50%)
export const DETECT_THRESHOLD = 0.5;

// The instructions we send to Gemini along with the photo.
// MULTI-LABEL: every type gets its own independent score, so a photo with
// a shirt AND pants can score high on both (they don't share 100%).
const PROMPT = `You are a clothing detector. Look at the photo and, for EACH of these garment types, estimate the probability that at least one garment of that type is clearly visible in the photo:

${LABELS.map((label) => `- ${label}: ${GARMENT_TYPES[label]}`).join("\n")}

Score every type independently, from 0 to 1. The scores do NOT need to add up to 1: if a person wears a shirt and pants, both should be close to 1.
Give "other" a high score only if the photo shows no garment of the other types.

Reply with ONLY a JSON object, no other text, in exactly this shape:
{"probabilities": {${LABELS.map((l) => `"${l}": <number 0-1>`).join(", ")}}}`;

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
    // Ask Gemini to reply with plain JSON (no extra text)
    generationConfig: { responseMimeType: "application/json" },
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

// Keeps only our labels, fixes bad numbers (clamps to 0-1), sorts highest first,
// and lists every garment above the threshold as "detected".
// Scores are independent, so they are NOT scaled to add up to 100%.
export function formatResult(rawProbabilities) {
  const results = LABELS.map((label) => {
    let p = Number(rawProbabilities?.[label]);
    if (!Number.isFinite(p) || p < 0) p = 0;
    if (p > 1 && p <= 100) p = p / 100; // in case Gemini answers 95 instead of 0.95
    p = Math.min(p, 1);
    return { label, percentage: Math.round(p * 1000) / 10 };
  }).sort((a, b) => b.percentage - a.percentage);

  if (results[0].percentage === 0) {
    throw new AIServiceError("Gemini returned no usable probabilities", 502);
  }

  let detected = results.filter((r) => r.percentage >= DETECT_THRESHOLD * 100);
  // "other" only makes sense when no real garment was found
  if (detected.some((r) => r.label !== "other")) {
    detected = detected.filter((r) => r.label !== "other");
  }

  return {
    detected, // e.g. [{label:"shirt",percentage:95},{label:"pant",percentage:92}]
    prediction: results[0].label, // top garment (kept so older code still works)
    confidence: results[0].percentage,
    results, // every type with its own score
  };
}
