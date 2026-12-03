import { Router } from "express";
import multer from "multer";
import { classifyGarment } from "../services/gemini.js";

const router = Router();

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE_MB = 5;

// Keep the upload in memory: we only forward it, never save it to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    const err = new Error("Only PNG, JPG and WEBP images are allowed");
    err.status = 400;
    cb(err);
  },
});

// POST /api/classify  — form-data field name: "image"
router.post("/classify", upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded. Send it in a form field named "image".' });
    }

    const result = await classifyGarment(req.file.buffer, req.file.mimetype);
    res.json(result);
  } catch (err) {
    next(err); // handled by the error handler in app.js
  }
});

export default router;
export { MAX_SIZE_MB };
