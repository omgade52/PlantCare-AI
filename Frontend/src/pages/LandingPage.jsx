import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  FileSearch,
  HeartPulse,
  Leaf,
  Microscope,
  ShieldCheck,
  Sparkles,
  Sprout,
  Upload,
} from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: 'Upload a Leaf',
    desc: 'Drag and drop or select a clear photograph of a single plant leaf from your device.',
    icon: Upload,
  },
  {
    num: '02',
    title: 'AI Analyzes the Image',
    desc: 'Our trained EfficientNetB0 model evaluates leaf patterns and generates a Grad-CAM attention map.',
    icon: Cpu,
  },
  {
    num: '03',
    title: 'Discover Plant Care Guidance',
    desc: 'Review verified symptoms, prevention steps, treatment guidance, and ask follow-up questions.',
    icon: Sparkles,
  },
];

const FEATURES = [
  {
    title: 'Intelligent Leaf Analysis',
    desc: 'Consistent 224×224 RGB preprocessing and visual Grad-CAM heatmaps show where the model focused.',
    icon: Microscope,
  },
  {
    title: 'Disease Identification',
    desc: 'Covers 38 supported PlantVillage leaf classes across 14 crops, including healthy leaf verification.',
    icon: FileSearch,
  },
  {
    title: 'Symptoms and Disease Information',
    desc: 'Clear, structured visual symptoms so you can cross-check the AI estimate against your plant.',
    icon: BookOpen,
  },
  {
    title: 'Prevention and Treatment Guidance',
    desc: 'Actionable, cautious care steps paired with a grounded Prediction AI & Farming PDF assistant.',
    icon: ShieldCheck,
  },
];

const PLANT_CATEGORIES = [
  { name: 'Tomato', classes: 10, note: '9 diseases • Healthy' },
  { name: 'Apple', classes: 4, note: 'Scab, Black Rot, Rust • Healthy' },
  { name: 'Corn (Maize)', classes: 4, note: '3 diseases • Healthy' },
  { name: 'Grape', classes: 4, note: '3 diseases • Healthy' },
  { name: 'Potato', classes: 3, note: 'Early & Late Blight • Healthy' },
  { name: 'Bell Pepper', classes: 2, note: 'Bacterial Spot • Healthy' },
  { name: 'Cherry', classes: 2, note: 'Powdery Mildew • Healthy' },
  { name: 'Peach', classes: 2, note: 'Bacterial Spot • Healthy' },
  { name: 'Strawberry', classes: 2, note: 'Leaf Scorch • Healthy' },
  { name: 'Orange (Citrus)', classes: 1, note: 'Huanglongbing' },
  { name: 'Squash', classes: 1, note: 'Powdery Mildew' },
  { name: 'Blueberry', classes: 1, note: 'Healthy' },
  { name: 'Raspberry', classes: 1, note: 'Healthy' },
  { name: 'Soybean', classes: 1, note: 'Healthy' },
];

export default function LandingPage({ onNavigate, onSelectCategory }) {
  return (
    <div className="pc-fade-in">
      {/* Hero Section */}
      <section className="py-5 py-lg-6">
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div
                className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-4 small fw-semibold"
                style={{ backgroundColor: '#EAF4EC', color: '#174D36', border: '1px solid #E3EBE4' }}
              >
                <Leaf size={14} />
                <span>AI-Assisted Plant Leaf Diagnostics</span>
              </div>

              <h1 className="display-4 fw-bold mb-3" style={{ lineHeight: 1.1 }}>
                Healthy Plants.
                <br />
                <span className="text-primary-green">Smarter Care.</span>
              </h1>

              <p className="fs-5 text-secondary-muted mb-4" style={{ maxWidth: 520, lineHeight: 1.65 }}>
                Discover plant health insights with AI-powered leaf disease detection and practical
                care guidance.
              </p>

              <div className="d-flex flex-wrap gap-3 mb-4">
                <button
                  type="button"
                  className="btn btn-forest px-4 py-3 d-inline-flex align-items-center gap-2"
                  onClick={() => onNavigate('scanner')}
                >
                  <span>Analyze Your Plant</span>
                  <ArrowRight size={18} />
                </button>
                <a
                  href="#how-it-works"
                  className="btn btn-outline-forest px-4 py-3 text-decoration-none"
                >
                  Explore How It Works
                </a>
              </div>

              <div className="d-flex flex-wrap gap-3 pt-2 text-secondary-muted small fw-medium">
                <span className="d-inline-flex align-items-center gap-2 text-nowrap">
                  <CheckCircle2 size={15} className="text-primary-green" />
                  AI-Powered Analysis
                </span>
                <span className="d-inline-flex align-items-center gap-2 text-nowrap">
                  <CheckCircle2 size={15} className="text-primary-green" />
                  38 Supported Classes
                </span>
                <span className="d-inline-flex align-items-center gap-2 text-nowrap">
                  <CheckCircle2 size={15} className="text-primary-green" />
                  Practical Care Guidance
                </span>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="pc-hero-frame bg-white">
                <img
                  src="/images/hero-leaf.jpg"
                  alt="Healthy vibrant green plant leaves with morning dew"
                  className="w-100 d-block"
                  style={{ height: 420, objectFit: 'cover' }}
                />

                {/* Floating UI Card 1 */}
                <div
                  className="pc-hero-float position-absolute top-0 start-0 m-3 p-3 d-none d-sm-flex align-items-center gap-3"
                  style={{ maxWidth: 280 }}
                >
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 40, height: 40, backgroundColor: '#EAF4EC', color: '#174D36' }}
                  >
                    <HeartPulse size={20} />
                  </div>
                  <div>
                    <div className="fw-semibold small text-forest text-nowrap">Leaf Health Check</div>
                    <div className="text-secondary-muted text-nowrap" style={{ fontSize: '0.76rem' }}>
                      EfficientNetB0 • Grad-CAM
                    </div>
                  </div>
                </div>

                {/* Floating UI Card 2 */}
                <div
                  className="pc-hero-float position-absolute bottom-0 end-0 m-3 p-3 d-flex align-items-center gap-3"
                  style={{ maxWidth: 295 }}
                >
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 40, height: 40, backgroundColor: '#174D36', color: '#FFFFFF' }}
                  >
                    <Sprout size={20} />
                  </div>
                  <div>
                    <div className="fw-semibold small text-nowrap" style={{ color: '#17251D' }}>
                      38 PlantVillage Classes
                    </div>
                    <div className="text-secondary-muted text-nowrap" style={{ fontSize: '0.76rem' }}>
                      14 Crops • Verified Guidance
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-5 bg-white border-top border-bottom" style={{ borderColor: '#E3EBE4' }}>
        <div className="container py-lg-4">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 600 }}>
            <div className="text-primary-green fw-semibold small text-uppercase mb-2" style={{ letterSpacing: '0.06em' }}>
              Simple Workflow
            </div>
            <h2 className="fw-bold display-6 mb-2">How It Works</h2>
            <p className="text-secondary-muted mb-0">
              From leaf photograph to structured agricultural guidance in three clear steps.
            </p>
          </div>

          <div className="row g-4">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className="col-md-4">
                  <div className="pc-surface pc-surface-hover h-100 p-4">
                    <div className="d-flex align-items-center justify-content-between mb-4">
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-3"
                        style={{ width: 46, height: 46, backgroundColor: '#EAF4EC', color: '#174D36' }}
                      >
                        <Icon size={22} />
                      </span>
                      <span className="fw-bold font-display fs-4" style={{ color: '#8BBF78' }}>
                        {step.num}
                      </span>
                    </div>
                    <h5 className="fw-bold mb-2">{step.title}</h5>
                    <p className="text-secondary-muted small mb-0" style={{ lineHeight: 1.6 }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-5">
        <div className="container py-lg-4">
          <div className="row align-items-end mb-5 g-3">
            <div className="col-lg-7">
              <div className="text-primary-green fw-semibold small text-uppercase mb-2" style={{ letterSpacing: '0.06em' }}>
                Platform Capabilities
              </div>
              <h2 className="fw-bold display-6 mb-0">Built for Clarity and Trust</h2>
            </div>
            <div className="col-lg-5 text-lg-end">
              <p className="text-secondary-muted small mb-0">
                Verified disease knowledge separated from AI explanations, with transparent confidence scores.
              </p>
            </div>
          </div>

          <div className="row g-4">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="col-md-6 col-lg-3">
                  <div className="pc-surface pc-surface-hover h-100 p-4">
                    <div
                      className="d-inline-flex align-items-center justify-content-center rounded-3 mb-3"
                      style={{ width: 44, height: 44, backgroundColor: '#EAF4EC', color: '#28734F' }}
                    >
                      <Icon size={21} />
                    </div>
                    <h6 className="fw-bold mb-2">{feat.title}</h6>
                    <p className="text-secondary-muted small mb-0" style={{ lineHeight: 1.6 }}>
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Plant Categories */}
      <section className="py-5 bg-white border-top border-bottom" style={{ borderColor: '#E3EBE4' }}>
        <div className="container py-lg-4">
          <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
            <div>
              <div className="text-primary-green fw-semibold small text-uppercase mb-2" style={{ letterSpacing: '0.06em' }}>
                Supported Coverage
              </div>
              <h2 className="fw-bold display-6 mb-1">Supported Plant Categories</h2>
              <p className="text-secondary-muted small mb-0">
                14 crops representing all 38 labeled classes in our trained PlantVillage model.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-forest px-3 py-2 small"
              onClick={() => onNavigate('catalog')}
            >
              Browse Full Disease Library
            </button>
          </div>

          <div className="row g-3 justify-content-center">
            {PLANT_CATEGORIES.map((cat) => (
              <div key={cat.name} className="col-6 col-md-4 col-lg-3">
                <button
                  type="button"
                  className="pc-surface pc-surface-hover w-100 text-start p-3 h-100"
                  onClick={() => onSelectCategory(cat.name)}
                >
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-2"
                      style={{ width: 32, height: 32, backgroundColor: '#EAF4EC', color: '#174D36' }}
                    >
                      <Sprout size={16} />
                    </span>
                    <span className="badge rounded-pill" style={{ backgroundColor: '#F7FAF7', color: '#28734F', border: '1px solid #E3EBE4' }}>
                      {cat.classes} {cat.classes === 1 ? 'class' : 'classes'}
                    </span>
                  </div>
                  <div className="fw-bold text-dark mb-1">{cat.name}</div>
                  <div className="text-secondary-muted" style={{ fontSize: '0.78rem' }}>
                    {cat.note}
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-5">
        <div className="container py-lg-4">
          <div
            className="pc-surface p-5 text-center mx-auto"
            style={{ backgroundColor: '#EAF4EC', borderColor: '#D2E4D6', maxWidth: 920 }}
          >
            <h2 className="display-6 fw-bold text-forest mb-3">Every Leaf Deserves Better Care.</h2>
            <p className="text-secondary-muted mx-auto mb-4" style={{ maxWidth: 520 }}>
              Upload a leaf photograph to inspect AI predictions, visual attention heatmaps, and
              verified care recommendations.
            </p>
            <button
              type="button"
              className="btn btn-forest px-4 py-3 d-inline-flex align-items-center gap-2"
              onClick={() => onNavigate('scanner')}
            >
              <span>Start Plant Analysis</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
