import { useState } from 'react';
import { BookOpen, Check, Copy, Sprout, User } from 'lucide-react';

function renderInlineBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedText({ text }) {
  const lines = (text || '').split('\n');
  return (
    <div className="d-flex flex-column gap-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} style={{ height: 4 }} />;
        if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="d-flex align-items-start gap-2 ps-1">
              <span className="text-primary-green fw-bold">•</span>
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          );
        }
        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="d-flex align-items-start gap-2 ps-1">
              <span className="text-primary-green fw-semibold">{numMatch[1]}</span>
              <span>{renderInlineBold(numMatch[2])}</span>
            </div>
          );
        }
        return <div key={idx}>{renderInlineBold(trimmed)}</div>;
      })}
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="d-flex align-items-start gap-2.5 pc-fade-in">
      <span
        className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 mt-1"
        style={{ width: 30, height: 30, backgroundColor: '#EAF4EC', color: '#174D36', border: '1px solid #D2E4D6' }}
      >
        <Sprout size={15} />
      </span>
      <div className="pc-msg-ai">
        <div className="pc-typing-dots" aria-label="Assistant is typing">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}

export default function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);
  const [expandedCit, setExpandedCit] = useState(null);
  const isUser = message.role === 'user';

  const handleCopy = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(message.content || '').then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  if (isUser) {
    return (
      <div className="d-flex justify-content-end align-items-start gap-2 pc-fade-in">
        <div className="pc-msg-user">
          <FormattedText text={message.content} />
        </div>
        <span
          className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 mt-1"
          style={{ width: 30, height: 30, backgroundColor: '#174D36', color: '#FFFFFF' }}
        >
          <User size={15} />
        </span>
      </div>
    );
  }

  return (
    <div className="d-flex justify-content-start align-items-start gap-2 pc-fade-in">
      <span
        className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 mt-1"
        style={{ width: 30, height: 30, backgroundColor: '#EAF4EC', color: '#174D36', border: '1px solid #D2E4D6' }}
      >
        <Sprout size={15} />
      </span>

      <div className="pc-msg-ai">
        <FormattedText text={message.content} />

        {message.citations?.length > 0 && (
          <div className="mt-2 pt-2 border-top" style={{ borderColor: '#E3EBE4' }}>
            <div className="d-flex flex-wrap align-items-center gap-1.5">
              <span className="small text-secondary-muted d-inline-flex align-items-center gap-1 me-1" style={{ fontSize: '0.75rem' }}>
                <BookOpen size={12} />
                Sources:
              </span>
              {message.citations.map((cit, cIdx) => {
                const isOpen = expandedCit === cIdx;
                return (
                  <button
                    key={cIdx}
                    type="button"
                    className="btn badge rounded-pill border-0"
                    style={{
                      backgroundColor: isOpen ? '#174D36' : '#EAF4EC',
                      color: isOpen ? '#FFFFFF' : '#174D36',
                      fontSize: '0.74rem',
                      padding: '0.32rem 0.65rem',
                    }}
                    onClick={() => setExpandedCit(isOpen ? null : cIdx)}
                  >
                    Page {cit.page}
                  </button>
                );
              })}
            </div>

            {expandedCit !== null && message.citations[expandedCit] && (
              <div
                className="mt-2 p-2.5 rounded-3 small text-secondary-muted"
                style={{ backgroundColor: '#F7FAF7', border: '1px solid #E3EBE4', fontSize: '0.8rem', lineHeight: 1.5 }}
              >
                <strong className="text-forest">Page {message.citations[expandedCit].page} excerpt:</strong>{' '}
                “{message.citations[expandedCit].excerpt}”
              </div>
            )}
          </div>
        )}

        <div className="d-flex justify-content-between align-items-center mt-2 pt-1" style={{ fontSize: '0.72rem', color: '#68766D' }}>
          <span>{message.timestamp || 'PlantCare AI'}</span>
          <button
            type="button"
            className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1"
            style={{ fontSize: '0.72rem', color: '#68766D' }}
            onClick={handleCopy}
          >
            {copied ? <Check size={12} className="text-primary-green" /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
