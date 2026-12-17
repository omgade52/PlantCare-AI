const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export function getSessionId() {
  try {
    let sid = sessionStorage.getItem('plantcare_session_id');
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem('plantcare_session_id', sid);
    }
    return sid;
  } catch {
    return 'default';
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function parseJsonResponse(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `${fallbackMessage} (HTTP ${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  const res = await fetchWithTimeout(apiUrl('/api/v1/health'), {}, 8000);
  return parseJsonResponse(res, 'Backend service unavailable');
}

export async function predictLeafDisease(file) {
  const formData = new FormData();
  formData.append('image', file);

  const res = await fetchWithTimeout(
    apiUrl('/api/v1/predict'),
    { method: 'POST', body: formData },
    35000
  );
  return parseJsonResponse(res, 'Prediction failed');
}

let _diseasesCache = null;

export async function fetchDiseases({ plant = '', healthy = '' } = {}) {
  if (!plant && healthy === '' && _diseasesCache) {
    return _diseasesCache;
  }

  const params = new URLSearchParams();
  if (plant) params.set('plant', plant);
  if (healthy !== '') params.set('healthy', healthy);

  const qs = params.toString();
  const res = await fetchWithTimeout(apiUrl(`/api/v1/diseases${qs ? `?${qs}` : ''}`), {}, 15000);
  const data = await parseJsonResponse(res, 'Failed to load disease catalog');
  if (!plant && healthy === '') {
    _diseasesCache = data;
  }
  return data;
}

export async function fetchFarmingChatStatus() {
  const res = await fetchWithTimeout(
    apiUrl('/api/v1/chat/farming/status'),
    { headers: { 'X-Session-ID': getSessionId() } },
    10000
  );
  return parseJsonResponse(res, 'Failed to load Farming AI status');
}

export async function uploadFarmingPdf(file) {
  const formData = new FormData();
  formData.append('pdf', file);

  const res = await fetchWithTimeout(
    apiUrl('/api/v1/chat/farming/upload-pdf'),
    {
      method: 'POST',
      headers: { 'X-Session-ID': getSessionId() },
      body: formData,
    },
    30000
  );
  return parseJsonResponse(res, 'Failed to index PDF');
}

export async function askFarmingChatbot(question, history = []) {
  const res = await fetchWithTimeout(
    apiUrl('/api/v1/chat/farming'),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-ID': getSessionId(),
      },
      body: JSON.stringify({ question, history }),
    },
    30000
  );
  return parseJsonResponse(res, 'Farming AI request failed');
}

export async function askPredictionChatbot(question, predictionContext, history = []) {
  const res = await fetchWithTimeout(
    apiUrl('/api/v1/chat/prediction'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        prediction_context: predictionContext,
        history,
      }),
    },
    30000
  );
  return parseJsonResponse(res, 'Prediction AI request failed');
}
