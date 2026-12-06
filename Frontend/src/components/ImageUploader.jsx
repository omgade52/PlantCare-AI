import { useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, Sparkles, Trash2, UploadCloud } from 'lucide-react';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function ImageUploader({ onSelectFile, previewUrl, selectedFile, loading, onSubmit, onClear }) {
  const inputRef = useRef(null);
  const cameraRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState('');

  const validateAndSelect = (file) => {
    setValidationError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setValidationError('Unsupported file format. Please upload a JPG, PNG, or WebP leaf image.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setValidationError('File exceeds the 10 MB size limit. Please choose a smaller image.');
      return;
    }
    onSelectFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelect(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="pc-surface p-4 no-print">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h5 className="fw-bold mb-0">Upload Leaf Image</h5>
        <span className="badge rounded-pill px-3 py-1" style={{ backgroundColor: '#EAF4EC', color: '#174D36' }}>
          JPG • PNG • WebP
        </span>
      </div>
      <p className="text-secondary-muted small mb-3">
        For best results, photograph a single leaf in clear natural light against a plain background.
      </p>

      <input
        id="leaf-image-input"
        name="leafImage"
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="d-none"
        onChange={(e) => validateAndSelect(e.target.files?.[0])}
      />
      <input
        id="leaf-camera-input"
        name="leafCamera"
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="d-none"
        onChange={(e) => validateAndSelect(e.target.files?.[0])}
      />

      {!previewUrl ? (
        <div
          role="button"
          tabIndex={0}
          className={`pc-dropzone p-5 text-center mb-3 ${dragActive ? 'drag-active' : ''}`}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
        >
          <div
            className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-4"
            style={{ width: 58, height: 58, backgroundColor: '#EAF4EC', color: '#174D36' }}
          >
            <UploadCloud size={26} />
          </div>
          <div className="fw-semibold text-dark mb-1">Drag and drop your leaf image here</div>
          <div className="small text-secondary-muted mb-3">Maximum file size: 10 MB</div>
          <div className="d-flex justify-content-center flex-wrap gap-2">
            <span className="btn btn-outline-forest btn-sm px-3 py-2 d-inline-flex align-items-center gap-2">
              <ImagePlus size={15} />
              <span>Browse Image</span>
            </span>
            <button
              type="button"
              className="btn btn-outline-forest btn-sm px-3 py-2 d-inline-flex align-items-center gap-2"
              onClick={(e) => {
                e.stopPropagation();
                cameraRef.current?.click();
              }}
            >
              <Camera size={15} />
              <span>Take Photo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-3">
          <div className="pc-dropzone p-3 text-center mb-2" style={{ cursor: 'default' }}>
            {loading && <div className="pc-scan-bar" />}
            <img
              src={previewUrl}
              alt="Selected leaf preview"
              className="img-fluid rounded-3"
              style={{ maxHeight: 280, objectFit: 'contain' }}
            />
          </div>

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 px-1">
            <div className="small text-secondary-muted text-truncate" style={{ maxWidth: 230 }}>
              <strong className="text-dark">{selectedFile?.name}</strong> • {(selectedFile?.size / 1024).toFixed(1)} KB
            </div>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-forest btn-sm px-2.5 py-1 d-inline-flex align-items-center gap-1"
                disabled={loading}
                onClick={() => inputRef.current?.click()}
              >
                <RefreshCw size={13} />
                <span>Change</span>
              </button>
              <button
                type="button"
                className="btn btn-outline-forest btn-sm px-2.5 py-1 d-inline-flex align-items-center gap-1 text-danger"
                disabled={loading}
                onClick={() => {
                  setValidationError('');
                  if (inputRef.current) inputRef.current.value = '';
                  onClear();
                }}
              >
                <Trash2 size={13} />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {validationError && (
        <div className="alert alert-danger py-2 small rounded-3 mb-3" role="alert">
          {validationError}
        </div>
      )}

      <button
        type="button"
        className="btn btn-forest w-100 py-2.5 d-inline-flex align-items-center justify-content-center gap-2"
        disabled={!selectedFile || loading}
        onClick={onSubmit}
      >
        {loading ? (
          <>
            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
            <span>Analyzing your leaf...</span>
          </>
        ) : (
          <>
            <Sparkles size={17} />
            <span>Analyze Leaf</span>
          </>
        )}
      </button>
    </div>
  );
}
