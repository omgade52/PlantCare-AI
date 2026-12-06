import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Printer, ShieldAlert } from 'lucide-react';

function ConfidenceRing({ percent, color }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div className="position-relative d-inline-flex align-items-center justify-content-center" style={{ width: 80, height: 80 }}>
      <svg width="80" height="80" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="40" cy="40" r={radius} stroke="#E3EBE4" strokeWidth="6.5" fill="none" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          stroke={color}
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="position-absolute text-center">
        <div className="fw-bold" style={{ fontSize: '0.9rem', color: '#17251D' }}>
          {percent.toFixed(1)}%
        </div>
      </div>
    </div>
  );
}

export default function PredictionResult({ result, previewUrl }) {
  const [viewMode, setViewMode] = useState('gradcam');

  if (!result) return null;

  const { is_uncertain, uncertainty_reason, confidence_level, prediction, top_predictions, gradcam_image, meta, disclaimer } = result;
  const confidencePct = prediction.confidence * 100;

  const uncertaintyHint =
    uncertainty_reason === 'blurry_or_low_detail'
      ? 'This image appears too blurry, blank, or low in detail to evaluate reliably.'
      : uncertainty_reason === 'non_leaf_likely'
      ? 'This image does not appear to show plant foliage within the 38 supported leaf classes.'
      : uncertainty_reason === 'ambiguous_classes'
      ? 'The top two candidate classes are too close in probability.'
      : uncertainty_reason === 'high_entropy_ood'
      ? 'The prediction distribution is spread across many classes, which often happens with non-leaf or cluttered images.'
      : 'The image may be blurry, poorly lit, not a leaf, or outside the 38 supported classes.';

  const statusBg = is_uncertain ? '#FEF3C7' : prediction.is_healthy ? '#EAF4EC' : '#FEF2F2';
  const statusColor = is_uncertain ? '#92400E' : prediction.is_healthy ? '#174D36' : '#991B1B';
  const ringColor = is_uncertain ? '#D97706' : prediction.is_healthy ? '#28734F' : '#DC2626';

  return (
    <div className="pc-surface p-4 mb-3 pc-fade-in">
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
            <span
              className="badge rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1.5"
              style={{ backgroundColor: statusBg, color: statusColor }}
            >
              {is_uncertain ? (
                <AlertTriangle size={14} />
              ) : prediction.is_healthy ? (
                <CheckCircle2 size={14} />
              ) : (
                <ShieldAlert size={14} />
              )}
              <span>
                {is_uncertain
                  ? 'Uncertain Prediction'
                  : prediction.is_healthy
                  ? 'Estimated Match: Healthy'
                  : 'Estimated Match: Disease'}
              </span>
            </span>

            {meta && (
              <span
                className="badge rounded-pill px-2.5 py-1 fw-medium"
                style={{ backgroundColor: '#F7FAF7', color: '#68766D', border: '1px solid #E3EBE4' }}
              >
                {meta.model_name} • {meta.inference_ms} ms
              </span>
            )}
          </div>

          <h3 className="fw-bold mb-1">
            {is_uncertain
              ? 'Unable to Confirm Diagnosis'
              : prediction.is_healthy
              ? `${prediction.plant} — Healthy`
              : `${prediction.plant}: ${prediction.disease}`}
          </h3>

          <button
            type="button"
            className="btn btn-outline-forest btn-sm px-3 py-1 mt-1 d-inline-flex align-items-center gap-1.5 no-print"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>
        </div>

        <div className="text-center">
          <ConfidenceRing percent={confidencePct} color={ringColor} />
          <div className="text-secondary-muted" style={{ fontSize: '0.7rem' }}>
            Match Score
          </div>
        </div>
      </div>

      {is_uncertain ? (
        <div
          className="p-3 rounded-3 small mb-3"
          style={{ backgroundColor: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' }}
          role="alert"
        >
          <strong>Uncertain prediction ({confidencePct.toFixed(1)}%):</strong> {uncertaintyHint} Please try a clearer single-leaf photo.
        </div>
      ) : confidence_level === 'moderate' ? (
        <div
          className="p-3 rounded-3 small mb-3"
          style={{ backgroundColor: '#EAF4EC', color: '#174D36', border: '1px solid #D2E4D6' }}
          role="alert"
        >
          Moderate confidence ({confidencePct.toFixed(1)}%). Cross-check the observed symptoms below against your plant.
        </div>
      ) : null}

      {(gradcam_image || previewUrl) && (
        <div className="p-3 rounded-4 mb-3" style={{ backgroundColor: '#F7FAF7', border: '1px solid #E3EBE4' }}>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
            <div className="d-flex align-items-center gap-2">
              <Eye size={16} className="text-primary-green" />
              <div>
                <div className="fw-semibold small">Visual Attention Map (Grad-CAM)</div>
                <div className="text-secondary-muted" style={{ fontSize: '0.76rem' }}>
                  Highlights leaf regions that influenced the prediction.
                </div>
              </div>
            </div>

            {gradcam_image && previewUrl && (
              <div className="btn-group btn-group-sm no-print" role="group">
                <button
                  type="button"
                  className={`btn ${viewMode === 'gradcam' ? 'btn-forest' : 'btn-outline-forest'}`}
                  onClick={() => setViewMode('gradcam')}
                >
                  AI Heatmap
                </button>
                <button
                  type="button"
                  className={`btn ${viewMode === 'original' ? 'btn-forest' : 'btn-outline-forest'}`}
                  onClick={() => setViewMode('original')}
                >
                  Original
                </button>
              </div>
            )}
          </div>

          <div className="text-center">
            <img
              src={viewMode === 'gradcam' && gradcam_image ? gradcam_image : previewUrl}
              alt={viewMode === 'gradcam' ? 'Grad-CAM attention overlay' : 'Uploaded leaf image'}
              className="img-fluid rounded-3"
              style={{ maxHeight: 220, objectFit: 'contain' }}
            />
          </div>
        </div>
      )}

      {top_predictions && top_predictions.length > 1 && (
        <div className="mb-3">
          <div className="small fw-semibold text-secondary-muted mb-2">Top Model Candidates</div>
          <div className="d-flex flex-column gap-2">
            {top_predictions.map((item) => {
              const pct = (item.confidence * 100).toFixed(1);
              return (
                <div key={item.class_id} className="small">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="fw-medium">
                      {item.plant} — {item.is_healthy ? 'Healthy' : item.disease}
                    </span>
                    <span className="text-secondary-muted fw-semibold">{pct}%</span>
                  </div>
                  <div className="progress" style={{ height: 6, backgroundColor: '#EAF4EC' }}>
                    <div className="progress-bar" style={{ width: `${pct}%`, backgroundColor: '#28734F' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-top pt-2 small text-secondary-muted" style={{ borderColor: '#E3EBE4' }}>
        {disclaimer}
      </div>
    </div>
  );
}
