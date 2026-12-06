import { useState } from 'react';
import { Leaf, Menu, X } from 'lucide-react';

export default function Navbar({ activePage, onNavigate, apiStatus }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page, sectionId = null) => {
    setMobileOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="pc-nav sticky-top no-print">
      <div className="container py-2">
        <div className="d-flex align-items-center justify-content-between gap-3">
          {/* Brand */}
          <button
            type="button"
            className="btn btn-link text-decoration-none d-flex align-items-center gap-2 p-0"
            onClick={() => handleNav('home')}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3"
              style={{ width: 36, height: 36, backgroundColor: '#174D36', color: '#FFFFFF' }}
            >
              <Leaf size={19} strokeWidth={2.2} />
            </span>
            <span className="font-display fw-bold fs-5 text-forest">PlantCare AI</span>
          </button>

          {/* Desktop Navigation */}
          <nav className="d-none d-lg-flex align-items-center gap-1" aria-label="Primary navigation">
            <button
              type="button"
              className={`pc-nav-link ${activePage === 'home' ? 'active' : ''}`}
              onClick={() => handleNav('home')}
            >
              Home
            </button>
            <button
              type="button"
              className="pc-nav-link"
              onClick={() => handleNav('home', 'how-it-works')}
            >
              How It Works
            </button>
            <button
              type="button"
              className={`pc-nav-link ${activePage === 'scanner' ? 'active' : ''}`}
              onClick={() => handleNav('scanner')}
            >
              Scanner
            </button>
            <button
              type="button"
              className={`pc-nav-link ${activePage === 'catalog' ? 'active' : ''}`}
              onClick={() => handleNav('catalog')}
            >
              Plant Diseases
            </button>
            <button
              type="button"
              className={`pc-nav-link ${activePage === 'farming-chat' ? 'active' : ''}`}
              onClick={() => handleNav('farming-chat')}
            >
              Farming AI
            </button>
            <button
              type="button"
              className={`pc-nav-link ${activePage === 'about' ? 'active' : ''}`}
              onClick={() => handleNav('about')}
            >
              About
            </button>
          </nav>

          {/* Right Actions */}
          <div className="d-none d-lg-flex align-items-center gap-2">
            <span
              className="badge rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 fw-medium"
              style={{
                backgroundColor: apiStatus === 'ok' ? '#EAF4EC' : '#FEF2F2',
                color: apiStatus === 'ok' ? '#174D36' : '#991B1B',
                border: '1px solid #E3EBE4',
                fontSize: '0.78rem',
              }}
              title="Backend inference service status"
            >
              <span
                className="rounded-circle d-inline-block"
                style={{
                  width: 7,
                  height: 7,
                  backgroundColor: apiStatus === 'ok' ? '#28734F' : apiStatus === 'checking' ? '#D97706' : '#DC2626',
                }}
              />
              {apiStatus === 'ok' ? 'System Ready' : apiStatus === 'checking' ? 'Connecting' : 'Offline'}
            </span>
            <button
              type="button"
              className="btn btn-forest px-3 py-2"
              onClick={() => handleNav('scanner')}
            >
              Get Started
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            className="btn btn-outline-forest d-lg-none p-2"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="d-lg-none pt-3 pb-3 border-top mt-2 d-flex flex-column gap-1 bg-white rounded-bottom-4 pc-fade-in"
            style={{ borderColor: '#E3EBE4' }}
          >
            <button type="button" className={`pc-nav-link text-start ${activePage === 'home' ? 'active' : ''}`} onClick={() => handleNav('home')}>
              Home
            </button>
            <button type="button" className="pc-nav-link text-start" onClick={() => handleNav('home', 'how-it-works')}>
              How It Works
            </button>
            <button type="button" className={`pc-nav-link text-start ${activePage === 'scanner' ? 'active' : ''}`} onClick={() => handleNav('scanner')}>
              Plant Health Scanner
            </button>
            <button type="button" className={`pc-nav-link text-start ${activePage === 'catalog' ? 'active' : ''}`} onClick={() => handleNav('catalog')}>
              Plant Diseases
            </button>
            <button type="button" className={`pc-nav-link text-start ${activePage === 'farming-chat' ? 'active' : ''}`} onClick={() => handleNav('farming-chat')}>
              Farming AI
            </button>
            <button type="button" className={`pc-nav-link text-start ${activePage === 'about' ? 'active' : ''}`} onClick={() => handleNav('about')}>
              About
            </button>
            <button type="button" className="btn btn-forest mt-2 py-2" onClick={() => handleNav('scanner')}>
              Get Started — Scan a Leaf
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
