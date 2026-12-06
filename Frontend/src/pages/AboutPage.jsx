import { AlertTriangle, Cpu, Database, Layers, Leaf, ShieldCheck } from 'lucide-react';

export default function AboutPage({ onNavigate }) {
  const stack = [
    {
      title: 'EfficientNetB0 Computer Vision',
      desc: 'Transfer-learning PyTorch classifier trained on 38 PlantVillage leaf classes (224×224 RGB) with Grad-CAM visual attention overlays.',
      icon: Cpu,
    },
    {
      title: 'Modular Monolith Backend',
      desc: 'Python & Flask REST API (/api/v1/) separating image validation, model inference, verified disease records, and grounded AI assistants.',
      icon: Layers,
    },
    {
      title: 'Verified Knowledge & PDF RAG',
      desc: 'Structured symptoms, prevention, and treatment guidance paired with a Farming PDF RAG chatbot that cites exact source pages.',
      icon: Database,
    },
  ];

  return (
    <div className="container py-5 pc-fade-in">
      {/* Intro */}
      <div className="row align-items-center g-5 mb-5">
        <div className="col-lg-6">
          <div
            className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-3 small fw-semibold"
            style={{ backgroundColor: '#EAF4EC', color: '#174D36', border: '1px solid #E3EBE4' }}
          >
            <Leaf size={14} />
            <span>About PlantCare AI</span>
          </div>
          <h1 className="display-5 fw-bold mb-3">Practical AI for Early Leaf Health Insights</h1>
          <p className="text-secondary-muted fs-5 mb-4" style={{ lineHeight: 1.65 }}>
            PlantCare AI is an AI-assisted plant leaf disease detection and decision-support platform
            built to help students, gardeners, and growers quickly identify common leaf conditions and
            access cautious, reference-backed care guidance.
          </p>
          <button
            type="button"
            className="btn btn-forest px-4 py-2.5"
            onClick={() => onNavigate('scanner')}
          >
            Open Plant Health Scanner
          </button>
        </div>
        <div className="col-lg-6">
          <div className="pc-hero-frame">
            <img
              src="/images/hero-leaf.jpg"
              alt="Healthy green leaf close-up"
              className="w-100 d-block"
              style={{ height: 340, objectFit: 'cover' }}
            />
          </div>
        </div>
      </div>

      {/* Technology Overview */}
      <div className="mb-5">
        <h3 className="fw-bold mb-4">How the Technology Works</h3>
        <div className="row g-4">
          {stack.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="col-md-4">
                <div className="pc-surface h-100 p-4">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-3 mb-3"
                    style={{ width: 44, height: 44, backgroundColor: '#EAF4EC', color: '#174D36' }}
                  >
                    <Icon size={21} />
                  </div>
                  <h6 className="fw-bold mb-2">{item.title}</h6>
                  <p className="text-secondary-muted small mb-0" style={{ lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Limitations & Scope */}
      <div className="pc-surface p-4 p-lg-5" style={{ backgroundColor: '#FFFFFF' }}>
        <div className="row g-4">
          <div className="col-md-6">
            <div className="d-flex align-items-center gap-2 mb-2 text-forest fw-bold">
              <ShieldCheck size={20} />
              <span>Project Scope</span>
            </div>
            <ul className="text-secondary-muted small mb-0 ps-3" style={{ lineHeight: 1.75 }}>
              <li>Supports leaf-only image classification across 38 PlantVillage classes (14 crops).</li>
              <li>Applies strict file validation and exact training preprocessing (224×224 RGB).</li>
              <li>Keeps verified disease facts separate from AI-generated summaries.</li>
            </ul>
          </div>
          <div className="col-md-6">
            <div className="d-flex align-items-center gap-2 mb-2 text-warning-emphasis fw-bold">
              <AlertTriangle size={20} />
              <span>Model Limitations</span>
            </div>
            <ul className="text-secondary-muted small mb-0 ps-3" style={{ lineHeight: 1.75 }}>
              <li>A confidence score is an estimate, not a guaranteed agricultural diagnosis.</li>
              <li>Images outside the 38 supported classes or poor lighting may produce uncertain results.</li>
              <li>Always consult a local agricultural extension officer before applying chemical treatments.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
