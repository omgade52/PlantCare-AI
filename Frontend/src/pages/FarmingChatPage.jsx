import { useEffect, useRef, useState } from 'react';
import { FileText, RotateCcw, Send, Sparkles, UploadCloud } from 'lucide-react';
import ChatMessage, { TypingIndicator } from '../components/ChatMessage';
import { askFarmingChatbot, fetchFarmingChatStatus, uploadFarmingPdf } from '../services/api';

const SUGGESTED_QUESTIONS = [
  'How should I water crops to prevent fungal diseases?',
  'What soil pH and drainage practices keep roots healthy?',
  'How does crop rotation prevent blight and bacterial spot?',
  'How do I manage nitrogen without attracting powdery mildew?',
];

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function makeWelcomeMessage() {
  return {
    role: 'assistant',
    content:
      'Hello! I am your **PlantCare Farming Assistant**. Ask me about soil health, irrigation, monsoon care, or integrated pest management — or upload your own agricultural PDF in the Knowledge Document panel.',
    citations: [],
    timestamp: nowLabel(),
  };
}

export default function FarmingChatPage() {
  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [pdfStatus, setPdfStatus] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [messages, setMessages] = useState([makeWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchFarmingChatStatus()
      .then((data) => setPdfStatus(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const handlePdfUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadMsg('');
    setError('');
    try {
      const data = await uploadFarmingPdf(file);
      setPdfStatus(data);
      setUploadMsg(`Indexed "${data.pdf_name}" (${data.page_count} pages, ${data.chunk_count} passages).`);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Indexed **${data.pdf_name}** (${data.page_count} pages). Ask me anything from this document!`,
          citations: [],
          timestamp: nowLabel(),
        },
      ]);
    } catch (err) {
      setError(err.message || 'Failed to upload PDF.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const sendQuestion = async (text) => {
    const question = (text || '').trim();
    if (!question || loading) return;

    const historyForApi = messages.map(({ role, content }) => ({ role, content }));
    const nextMessages = [...messages, { role: 'user', content: question, timestamp: nowLabel() }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const data = await askFarmingChatbot(question, historyForApi);
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: data.answer,
          citations: data.citations || [],
          timestamp: nowLabel(),
        },
      ]);
    } catch (err) {
      setError(err.message || 'Unable to get an answer right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5 pc-fade-in">
      <div className="mb-4">
        <div className="text-primary-green fw-semibold small text-uppercase mb-1" style={{ letterSpacing: '0.06em' }}>
          PDF Knowledge Assistant
        </div>
        <h1 className="display-5 fw-bold mb-2">Farming AI Assistant</h1>
        <p className="text-secondary-muted mb-0">
          Ask practical farming questions grounded in your indexed agricultural PDF guide with clickable page citations.
        </p>
      </div>

      <div className="row g-4 align-items-stretch">
        {/* Sidebar (below chat on mobile, left on lg+) */}
        <div className="col-lg-4 order-2 order-lg-1 d-flex flex-column">
          <div className="pc-surface p-4 mb-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <FileText size={18} className="text-primary-green" />
                <h6 className="fw-bold mb-0">Knowledge Document</h6>
              </div>
              <span className="badge rounded-pill px-2.5 py-1" style={{ backgroundColor: '#EAF4EC', color: '#174D36' }}>
                RAG Active
              </span>
            </div>

            <div className="p-3 rounded-3 mb-3" style={{ backgroundColor: '#F7FAF7', border: '1px solid #E3EBE4' }}>
              <div className="small text-secondary-muted mb-1">Active PDF</div>
              <div className="fw-semibold text-dark small text-truncate">
                {pdfStatus?.loaded ? pdfStatus.pdf_name : 'Loading...'}
              </div>
              {pdfStatus?.loaded && (
                <div className="small text-secondary-muted mt-1">
                  {pdfStatus.page_count} pages • {pdfStatus.chunk_count} indexed passages
                </div>
              )}
            </div>

            <input
              id="farming-pdf-input"
              name="farmingPdf"
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="d-none"
              onChange={(e) => handlePdfUpload(e.target.files?.[0])}
            />

            <div
              role="button"
              tabIndex={0}
              className={`pc-dropzone p-3 text-center ${dragActive ? 'drag-active' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.[0]) handlePdfUpload(e.dataTransfer.files[0]);
              }}
            >
              <UploadCloud size={20} className="text-primary-green mb-1" />
              <div className="small fw-semibold text-dark">
                {uploading ? 'Indexing PDF...' : 'Drop custom PDF or click to upload'}
              </div>
              <div className="text-secondary-muted" style={{ fontSize: '0.74rem' }}>
                Isolated to your browser session
              </div>
            </div>

            {uploadMsg && (
              <div className="p-2.5 rounded-3 small mt-2" style={{ backgroundColor: '#EAF4EC', color: '#174D36' }}>
                {uploadMsg}
              </div>
            )}
          </div>

          <div className="pc-surface p-4 flex-grow-1">
            <div className="d-flex align-items-center gap-2 mb-3">
              <Sparkles size={16} className="text-primary-green" />
              <h6 className="fw-bold mb-0">Suggested Farmer Questions</h6>
            </div>
            <div className="d-flex flex-column gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="btn btn-outline-forest text-start small py-2 px-3"
                  disabled={loading}
                  onClick={() => sendQuestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Workspace (first on mobile, right on lg+) */}
        <div className="col-lg-8 order-1 order-lg-2">
          <div className="pc-surface p-4 h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom" style={{ borderColor: '#E3EBE4' }}>
              <div>
                <h6 className="fw-bold mb-0">Farming Problem Assistant</h6>
                <div className="text-secondary-muted" style={{ fontSize: '0.78rem' }}>
                  Grounded in {pdfStatus?.pdf_name || 'your PDF'} • Click Page pills for excerpts
                </div>
              </div>
              <div className="d-flex align-items-center gap-2 flex-shrink-0">
                <span
                  className="badge rounded-pill px-3 py-1 fw-medium d-none d-sm-inline"
                  style={{ backgroundColor: '#F7FAF7', color: '#68766D', border: '1px solid #E3EBE4' }}
                >
                  {pdfStatus?.llm_mode === 'groq' || pdfStatus?.llm_mode === 'gemini'
                    ? `${pdfStatus.llm_mode.toUpperCase()} + PDF`
                    : 'Grounded PDF RAG'}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-forest btn-sm px-3 py-1 d-inline-flex align-items-center gap-2 text-nowrap flex-shrink-0"
                  onClick={() => {
                    setMessages([makeWelcomeMessage()]);
                    setError('');
                  }}
                >
                  <RotateCcw size={13} />
                  <span>New Chat</span>
                </button>
              </div>
            </div>

            <div className="pc-chat-box flex-grow-1 mb-3 d-flex flex-column gap-3">
              {messages.map((msg, idx) => (
                <ChatMessage key={idx} message={msg} />
              ))}
              {loading && <TypingIndicator />}
              <div ref={chatEndRef} />
            </div>

            {error && <div className="alert alert-danger py-2 small mb-2">{error}</div>}

            <form
              className="pc-chat-composer"
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
            >
              <input
                id="farming-chat-input"
                name="farmingChatInput"
                type="text"
                placeholder="Ask a farming question..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <button
                type="submit"
                className="btn btn-forest px-3 py-2 d-inline-flex align-items-center gap-2 flex-shrink-0"
                style={{ borderRadius: '10px' }}
                disabled={loading || !input.trim()}
              >
                <Send size={15} />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
