import { useEffect, useRef, useState } from 'react';
import { MessageSquare, RotateCcw, Send } from 'lucide-react';
import ChatMessage, { TypingIndicator } from './ChatMessage';
import { askPredictionChatbot } from '../services/api';

const QUICK_PROMPTS = [
  'How do I treat this safely?',
  'How can I prevent it from spreading?',
  'What symptoms should I double-check?',
];

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function PredictionChatPanel({ result }) {
  const chatEndRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const buildGreeting = (res) => {
    const p = res.prediction;
    const label = res.is_uncertain
      ? 'this uncertain scan'
      : p.is_healthy
      ? `**${p.plant} (Healthy)**`
      : `**${p.plant} — ${p.disease}**`;
    return {
      role: 'assistant',
      content: `Ask me anything about ${label}. Answers are grounded in the verified care record.`,
      timestamp: nowLabel(),
    };
  };

  useEffect(() => {
    if (!result?.prediction) return;
    setMessages([buildGreeting(result)]);
    setError('');
  }, [result]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  if (!result) return null;

  const predictionContext = {
    ...result.prediction,
    is_uncertain: result.is_uncertain,
  };

  const sendMessage = async (text) => {
    const question = (text || '').trim();
    if (!question || loading) return;

    const historyForApi = messages.map(({ role, content }) => ({ role, content }));
    const nextHistory = [...messages, { role: 'user', content: question, timestamp: nowLabel() }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const data = await askPredictionChatbot(question, predictionContext, historyForApi);
      setMessages([
        ...nextHistory,
        { role: 'assistant', content: data.answer, timestamp: nowLabel() },
      ]);
    } catch (err) {
      setError(err.message || 'Could not reach the Prediction Assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pc-surface p-4 no-print pc-fade-in">
      <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom" style={{ borderColor: '#E3EBE4' }}>
        <div className="d-flex align-items-center gap-2">
          <MessageSquare size={18} className="text-primary-green" />
          <div>
            <h6 className="fw-bold mb-0">Prediction Assistant</h6>
            <div className="text-secondary-muted" style={{ fontSize: '0.76rem' }}>
              Scoped to your current leaf diagnosis
            </div>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="badge rounded-pill px-2.5 py-1" style={{ backgroundColor: '#EAF4EC', color: '#174D36' }}>
            Diagnosis AI
          </span>
          <button
            type="button"
            className="btn btn-outline-forest btn-sm px-2 py-1 d-inline-flex align-items-center gap-1"
            onClick={() => setMessages([buildGreeting(result)])}
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="btn pc-pill-chip"
            disabled={loading}
            onClick={() => sendMessage(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="pc-chat-box-sm mb-3 d-flex flex-column gap-3">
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
          sendMessage(input);
        }}
      >
        <input
          id="prediction-chat-input"
          name="predictionChatInput"
          type="text"
          placeholder="Ask about symptoms, treatment, or spread..."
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
          <Send size={14} />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
