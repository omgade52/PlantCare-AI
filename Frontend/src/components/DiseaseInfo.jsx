import { useState } from 'react';
import { BookOpen, ExternalLink, ShieldCheck, Sprout, Stethoscope } from 'lucide-react';

export default function DiseaseInfo({ result }) {
  const [activeTab, setActiveTab] = useState('overview');

  if (!result) return null;
  const { explanation, knowledge } = result;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    ...(knowledge
      ? [
          { id: 'symptoms', label: 'Symptoms', icon: Stethoscope },
          { id: 'prevention', label: 'Prevention', icon: ShieldCheck },
          { id: 'treatment', label: 'Treatment', icon: Sprout },
        ]
      : []),
  ];

  return (
    <div className="pc-surface p-4 mb-3 pc-fade-in">
      <div className="d-flex flex-wrap gap-2 border-bottom pb-3 mb-3 no-print" style={{ borderColor: '#E3EBE4' }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`btn btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 ${
                active ? 'btn-forest' : 'btn-outline-forest'
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div>
          <h6 className="fw-bold mb-2">Care Overview</h6>
          <p className="mb-0 text-secondary-muted" style={{ lineHeight: 1.7 }}>
            {explanation?.summary}
          </p>
        </div>
      )}

      {knowledge && activeTab === 'symptoms' && (
        <div>
          <h6 className="fw-bold text-forest mb-2">Observed Symptoms</h6>
          <ul className="mb-0 ps-3 text-secondary-muted" style={{ lineHeight: 1.7 }}>
            {knowledge.symptoms?.map((item, idx) => (
              <li key={idx} className="mb-1">{item}</li>
            ))}
          </ul>
        </div>
      )}

      {knowledge && activeTab === 'prevention' && (
        <div>
          <h6 className="fw-bold text-forest mb-2">Prevention Guidance</h6>
          <ul className="mb-0 ps-3 text-secondary-muted" style={{ lineHeight: 1.7 }}>
            {knowledge.prevention?.map((item, idx) => (
              <li key={idx} className="mb-1">{item}</li>
            ))}
          </ul>
        </div>
      )}

      {knowledge && activeTab === 'treatment' && (
        <div>
          <h6 className="fw-bold text-forest mb-2">Treatment &amp; Next Steps</h6>
          <p className="small text-secondary-muted mb-2">
            Confirm the observed visual symptoms on your plant before applying any treatment.
          </p>
          <ul className="mb-2 ps-3 text-secondary-muted" style={{ lineHeight: 1.7 }}>
            {knowledge.treatment?.map((item, idx) => (
              <li key={idx} className="mb-1">{item}</li>
            ))}
          </ul>
          {knowledge.references?.length > 0 && (
            <div className="border-top pt-2 small text-secondary-muted" style={{ borderColor: '#E3EBE4' }}>
              <strong>Reference:</strong>{' '}
              {knowledge.references.map((url, idx) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-green d-inline-flex align-items-center gap-1 me-2"
                >
                  <span>{url}</span>
                  <ExternalLink size={12} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
