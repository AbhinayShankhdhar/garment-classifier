import { useRef, useState } from "react";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE_MB = 5;

// Drag-and-drop area that also opens the file picker when clicked
export default function UploadBox({ previewUrl, onFileSelected, onError, disabled }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(file) {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      onError("Please choose a PNG, JPG or WEBP image.");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      onError(`That image is too large. The limit is ${MAX_SIZE_MB} MB.`);
      return;
    }
    onFileSelected(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (!disabled) handleFile(event.dataTransfer.files[0]);
  }

  return (
    <div
      className={`upload-box ${isDragging ? "dragging" : ""} ${previewUrl ? "has-image" : ""}`}
      onClick={() => !disabled && inputRef.current.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && !disabled && inputRef.current.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        hidden
        onChange={(e) => {
          handleFile(e.target.files[0]);
          e.target.value = ""; // lets you pick the same file again
        }}
      />

      {previewUrl ? (
        <img src={previewUrl} alt="Selected garment" className="preview" />
      ) : (
        <div className="upload-hint">
          <span className="upload-icon">👕</span>
          <p className="upload-title">Drop a garment photo here</p>
          <p className="upload-sub">or click to choose · PNG, JPG, WEBP · max {MAX_SIZE_MB} MB</p>
        </div>
      )}
    </div>
  );
}
