import { AlertCircle, Leaf, ScanLine } from 'lucide-react';
import ImageUploader from '../components/ImageUploader';
import PredictionResult from '../components/PredictionResult';
import DiseaseInfo from '../components/DiseaseInfo';
import PredictionChatPanel from '../components/PredictionChatPanel';

export default function Detection({
  selectedFile,
  previewUrl,
  loading,
  error,
  result,
  onSelectFile,
  onClear,
  onSubmit,
}) {
  return (
    <div className="container py-5 pc-fade-in">
      <div className="mb-4">
        <div className="text-primary-green fw-semibold small text-uppercase mb-1" style={{ letterSpacing: '0.06em' }}>
          AI Diagnostics Workspace
        </div>
        <h1 className="display-5 fw-bold mb-2">Plant Health Scanner</h1>
        <p className="text-secondary-muted mb-0">
          Upload a clear image of a plant leaf to explore its health.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <ImageUploader
            onSelectFile={onSelectFile}
            previewUrl={previewUrl}
            selectedFile={selectedFile}
            loading={loading}
            onSubmit={onSubmit}
            onClear={onClear}
          />
        </div>

        <div className="col-lg-7">
          {error && (
            <div
              className="pc-surface p-4 mb-3 d-flex align-items-start gap-3"
              style={{ borderColor: '#FECACA', backgroundColor: '#FEF2F2' }}
              role="alert"
            >
              <AlertCircle size={22} className="text-danger flex-shrink-0 mt-1" />
              <div>
                <h6 className="fw-bold text-danger mb-1">Analysis Could Not Be Completed</h6>
                <p className="small text-danger mb-0">{error}</p>
              </div>
            </div>
          )}

          {loading && (
            <div className="pc-surface p-5 text-center pc-fade-in">
              <div
                className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
                style={{ width: 64, height: 64, backgroundColor: '#EAF4EC', color: '#174D36' }}
              >
                <ScanLine size={28} />
              </div>
              <h5 className="fw-bold mb-2">Analyzing your leaf...</h5>
              <p className="text-secondary-muted small mb-0 mx-auto" style={{ maxWidth: 380 }}>
                Running EfficientNetB0 inference, generating the Grad-CAM attention map, and
                retrieving verified care guidance.
              </p>
            </div>
          )}

          {!loading && !result && !error && (
            <div className="pc-surface p-5 h-100 d-flex flex-column justify-content-center text-center">
              <div
                className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
                style={{ width: 64, height: 64, backgroundColor: '#EAF4EC', color: '#174D36' }}
              >
                <Leaf size={28} />
              </div>
              <h5 className="fw-bold mb-2">Ready for Leaf Analysis</h5>
              <p className="text-secondary-muted small mb-0 mx-auto" style={{ maxWidth: 420, lineHeight: 1.6 }}>
                Select a leaf photograph in the upload panel and click <strong>Analyze Leaf</strong> to inspect
                predicted condition, confidence score, Grad-CAM heatmap, and care guidance.
              </p>
            </div>
          )}

          {!loading && result && (
            <>
              <PredictionResult result={result} previewUrl={previewUrl} />
              <DiseaseInfo result={result} />
              <PredictionChatPanel result={result} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
