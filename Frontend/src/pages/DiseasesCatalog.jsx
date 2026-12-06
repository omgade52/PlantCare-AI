import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, ExternalLink, Search, ShieldAlert, Sprout } from 'lucide-react';
import { fetchDiseases } from '../services/api';

export default function DiseasesCatalog({ initialPlant = 'All' }) {
  const [diseases, setDiseases] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedPlant, setSelectedPlant] = useState(initialPlant);
  const [filterHealthy, setFilterHealthy] = useState('all');
  const [activeRecord, setActiveRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedPlant(initialPlant || 'All');
  }, [initialPlant]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchDiseases()
      .then((data) => {
        if (active) {
          setDiseases(data.diseases || []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load disease library.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const plants = useMemo(() => {
    const unique = Array.from(new Set(diseases.map((d) => d.plant)));
    return ['All', ...unique];
  }, [diseases]);

  const filtered = diseases.filter((item) => {
    if (selectedPlant !== 'All' && item.plant !== selectedPlant) return false;
    if (filterHealthy === 'healthy' && !item.is_healthy) return false;
    if (filterHealthy === 'diseased' && item.is_healthy) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      item.plant.toLowerCase().includes(q) ||
      (item.disease || 'healthy').toLowerCase().includes(q)
    );
  });

  // Editorial Disease Detail View
  if (activeRecord) {
    return (
      <div className="container py-5 pc-fade-in" style={{ maxWidth: 880 }}>
        <button
          type="button"
          className="btn btn-outline-forest px-3 py-2 mb-4 d-inline-flex align-items-center gap-2 small"
          onClick={() => setActiveRecord(null)}
        >
          <ArrowLeft size={16} />
          <span>Back to Disease Library</span>
        </button>

        <article className="pc-surface p-4 p-lg-5">
          <div className="d-flex align-items-center gap-2 mb-3">
            <span
              className="badge rounded-pill px-3 py-1.5 fw-semibold"
              style={{
                backgroundColor: activeRecord.is_healthy ? '#EAF4EC' : '#FEF2F2',
                color: activeRecord.is_healthy ? '#174D36' : '#991B1B',
              }}
            >
              {activeRecord.is_healthy ? 'Healthy Leaf' : 'Plant Disease'}
            </span>
            <span className="text-secondary-muted small">{activeRecord.plant} • Leaf</span>
          </div>

          <h1 className="display-6 fw-bold mb-2">
            {activeRecord.plant} — {activeRecord.is_healthy ? 'Healthy Leaf' : activeRecord.disease}
          </h1>
          <p className="text-secondary-muted fs-6 mb-4 pb-4 border-bottom" style={{ borderColor: '#E3EBE4' }}>
            {activeRecord.is_healthy
              ? `Verified healthy leaf characteristics and preventive care guidance for ${activeRecord.plant}.`
              : `Verified identification signs, prevention practices, and treatment guidance for ${activeRecord.disease} on ${activeRecord.plant}.`}
          </p>

          <div className="row g-4">
            <div className="col-12">
              <h5 className="fw-bold text-forest mb-2">Observed Symptoms</h5>
              <ul className="text-secondary-muted mb-0 ps-3" style={{ lineHeight: 1.75 }}>
                {activeRecord.symptoms?.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="col-md-6">
              <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#F7FAF7', border: '1px solid #E3EBE4' }}>
                <h6 className="fw-bold text-forest mb-2">Prevention Guidance</h6>
                <ul className="text-secondary-muted small mb-0 ps-3" style={{ lineHeight: 1.7 }}>
                  {activeRecord.prevention?.map((s, i) => (
                    <li key={i} className="mb-1">{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#EAF4EC', border: '1px solid #D2E4D6' }}>
                <h6 className="fw-bold text-forest mb-2">Treatment &amp; Next Steps</h6>
                <ul className="text-secondary-muted small mb-0 ps-3" style={{ lineHeight: 1.7 }}>
                  {activeRecord.treatment?.map((s, i) => (
                    <li key={i} className="mb-1">{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {activeRecord.references?.length > 0 && (
            <div className="mt-4 pt-3 border-top small text-secondary-muted d-flex align-items-center gap-2 flex-wrap" style={{ borderColor: '#E3EBE4' }}>
              <BookOpen size={15} className="text-primary-green" />
              <strong>Source Reference:</strong>
              <a
                href={activeRecord.references[0]}
                target="_blank"
                rel="noreferrer"
                className="text-primary-green d-inline-flex align-items-center gap-1"
              >
                <span>{activeRecord.references[0]}</span>
                <ExternalLink size={13} />
              </a>
            </div>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="container py-5 pc-fade-in">
      {/* Header */}
      <div className="mb-4">
        <div className="text-primary-green fw-semibold small text-uppercase mb-2" style={{ letterSpacing: '0.06em' }}>
          Knowledge Base
        </div>
        <h1 className="display-5 fw-bold mb-2">Plant Disease Library</h1>
        <p className="text-secondary-muted mb-0" style={{ maxWidth: 620 }}>
          Explore all 38 supported PlantVillage leaf classes, visual symptoms, prevention practices,
          and verified care references.
        </p>
      </div>

      {/* Filters */}
      <div className="pc-surface p-4 mb-4">
        <div className="row g-3 align-items-center mb-3">
          <div className="col-md-8">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0" style={{ borderColor: '#E3EBE4' }}>
                <Search size={17} className="text-secondary-muted" />
              </span>
              <input
                id="catalog-search-input"
                name="catalogSearch"
                type="search"
                className="form-control border-start-0"
                style={{ borderColor: '#E3EBE4' }}
                placeholder="Search plant or disease..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              id="catalog-health-filter"
              name="catalogHealthFilter"
              className="form-select"
              style={{ borderColor: '#E3EBE4' }}
              value={filterHealthy}
              onChange={(e) => setFilterHealthy(e.target.value)}
            >
              <option value="all">All Classes ({diseases.length})</option>
              <option value="diseased">Diseased Only</option>
              <option value="healthy">Healthy Only</option>
            </select>
          </div>
        </div>

        <div className="pc-pill-strip">
          {plants.map((plant) => (
            <button
              key={plant}
              type="button"
              className={`btn btn-sm rounded-pill px-3 text-nowrap flex-shrink-0 ${
                selectedPlant === plant ? 'btn-forest' : 'btn-outline-forest'
              }`}
              onClick={() => setSelectedPlant(plant)}
            >
              {plant}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="text-center py-5 text-secondary-muted">Loading disease library...</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {!loading && !error && (
        <div className="row g-3">
          {filtered.map((item) => (
            <div key={item.id} className="col-md-6 col-lg-4">
              <div className="pc-surface pc-surface-hover h-100 p-4 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="d-inline-flex align-items-center gap-2 fw-bold text-dark">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-2"
                      style={{ width: 28, height: 28, backgroundColor: '#EAF4EC', color: '#174D36' }}
                    >
                      {item.is_healthy ? <Sprout size={15} /> : <ShieldAlert size={15} />}
                    </span>
                    {item.plant}
                  </span>
                  <span
                    className="badge rounded-pill px-2.5 py-1 fw-medium"
                    style={{
                      backgroundColor: item.is_healthy ? '#EAF4EC' : '#FEF2F2',
                      color: item.is_healthy ? '#174D36' : '#991B1B',
                      fontSize: '0.75rem',
                    }}
                  >
                    {item.is_healthy ? 'Healthy' : 'Disease'}
                  </span>
                </div>

                <h6 className="fw-bold text-primary-green mb-2">
                  {item.is_healthy ? 'Healthy Leaf' : item.disease}
                </h6>
                <p className="small text-secondary-muted mb-4 flex-grow-1" style={{ lineHeight: 1.6 }}>
                  {item.symptoms?.[0]}
                </p>

                <button
                  type="button"
                  className="btn btn-outline-forest btn-sm w-100 py-2"
                  onClick={() => setActiveRecord(item)}
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
