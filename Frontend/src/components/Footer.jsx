import { Leaf } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="bg-white border-top mt-auto py-5 no-print" style={{ borderColor: '#E3EBE4' }}>
      <div className="container">
        <div className="row g-4 align-items-start justify-content-between">
          <div className="col-lg-5">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-3"
                style={{ width: 30, height: 30, backgroundColor: '#174D36', color: '#FFFFFF' }}
              >
                <Leaf size={16} strokeWidth={2.2} />
              </span>
              <span className="font-display fw-bold fs-5 text-forest">PlantCare AI</span>
            </div>
            <p className="text-secondary-muted small mb-0" style={{ maxWidth: 380, lineHeight: 1.6 }}>
              AI-powered plant leaf disease detection and practical agricultural care guidance across
              38 supported PlantVillage classes.
            </p>
          </div>

          <div className="col-lg-6">
            <div className="d-flex flex-wrap gap-3 justify-content-lg-end mb-3">
              <button type="button" className="btn btn-link p-0 text-decoration-none text-secondary-muted small fw-medium" onClick={() => onNavigate('home')}>
                Home
              </button>
              <button type="button" className="btn btn-link p-0 text-decoration-none text-secondary-muted small fw-medium" onClick={() => onNavigate('scanner')}>
                Plant Health Scanner
              </button>
              <button type="button" className="btn btn-link p-0 text-decoration-none text-secondary-muted small fw-medium" onClick={() => onNavigate('catalog')}>
                Disease Library
              </button>
              <button type="button" className="btn btn-link p-0 text-decoration-none text-secondary-muted small fw-medium" onClick={() => onNavigate('farming-chat')}>
                Farming AI
              </button>
              <button type="button" className="btn btn-link p-0 text-decoration-none text-secondary-muted small fw-medium" onClick={() => onNavigate('about')}>
                About
              </button>
            </div>
            <p className="text-secondary-muted small text-lg-end mb-0" style={{ fontSize: '0.8rem' }}>
              Disclaimer: PlantCare AI is a decision-support tool, not a substitute for certified
              agronomic diagnosis. Always confirm treatments with local agricultural specialists.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
