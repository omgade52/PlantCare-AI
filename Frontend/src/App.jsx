import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LandingPage from './pages/LandingPage';
import Detection from './pages/Detection';
import DiseasesCatalog from './pages/DiseasesCatalog';
import FarmingChatPage from './pages/FarmingChatPage';
import AboutPage from './pages/AboutPage';
import { fetchHealth, predictLeafDisease } from './services/api';

const PAGE_TO_HASH = {
  home: '#/home',
  scanner: '#/scanner',
  catalog: '#/diseases',
  'farming-chat': '#/farming-ai',
  about: '#/about',
};

const HASH_TO_PAGE = {
  '': 'home',
  '#/': 'home',
  '#/home': 'home',
  '#/scanner': 'scanner',
  '#/diseases': 'catalog',
  '#/farming-ai': 'farming-chat',
  '#/about': 'about',
};

function getInitialPage() {
  return HASH_TO_PAGE[window.location.hash] || 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [catalogPlant, setCatalogPlant] = useState('All');
  const [apiStatus, setApiStatus] = useState('checking');

  // Persisted scanner state across tab navigation
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanResult, setScanResult] = useState(null);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getInitialPage());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    let timerId = null;
    let failCount = 0;

    const scheduleNext = (delayMs) => {
      if (!active) return;
      timerId = setTimeout(checkHealth, delayMs);
    };

    const checkHealth = () => {
      fetchHealth()
        .then(() => {
          if (!active) return;
          failCount = 0;
          setApiStatus('ok');
          scheduleNext(20000);
        })
        .catch(() => {
          if (!active) return;
          failCount += 1;
          setApiStatus('offline');
          const retryMs = failCount === 1 ? 2000 : failCount === 2 ? 4000 : 10000;
          scheduleNext(retryMs);
        });
    };

    checkHealth();

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const navigate = (page, sectionId = null) => {
    if (page === 'catalog' && !sectionId) {
      setCatalogPlant('All');
    }
    const targetHash = PAGE_TO_HASH[page] || '#/home';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setActivePage(page);

    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectCategory = (plantName) => {
    setCatalogPlant(plantName);
    navigate('catalog');
  };

  const handleSelectFile = (file) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setScanError('');
    setScanResult(null);
  };

  const handleClearScan = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setScanError('');
    setScanResult(null);
  };

  const handleAnalyzeLeaf = async () => {
    if (!selectedFile || scanLoading) return;
    setScanLoading(true);
    setScanError('');
    try {
      const data = await predictLeafDisease(selectedFile);
      setScanResult(data);
    } catch (err) {
      setScanError(err.message || 'Unable to analyze the image. Please verify the backend server is running.');
    } finally {
      setScanLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Navbar activePage={activePage} onNavigate={navigate} apiStatus={apiStatus} />

      <main className="flex-grow-1">
        {activePage === 'home' && (
          <LandingPage onNavigate={navigate} onSelectCategory={handleSelectCategory} />
        )}
        {activePage === 'scanner' && (
          <Detection
            selectedFile={selectedFile}
            previewUrl={previewUrl}
            loading={scanLoading}
            error={scanError}
            result={scanResult}
            onSelectFile={handleSelectFile}
            onClear={handleClearScan}
            onSubmit={handleAnalyzeLeaf}
          />
        )}
        {activePage === 'catalog' && <DiseasesCatalog initialPlant={catalogPlant} />}
        {activePage === 'farming-chat' && <FarmingChatPage />}
        {activePage === 'about' && <AboutPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
