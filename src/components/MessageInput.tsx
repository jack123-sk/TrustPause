import React, { useState } from 'react';
import { Search, RotateCcw, Lock, AlertCircle } from 'lucide-react';

interface MessageInputProps {
  messageText: string;
  onChangeText: (text: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  isAnalyzing: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({
  messageText,
  onChangeText,
  onAnalyze,
  onClear,
  isAnalyzing,
}) => {
  const [validationError, setValidationError] = useState<string | null>(null);
  const charCount = messageText.length;
  const isEmpty = messageText.trim().length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEmpty) {
      setValidationError('Please paste or type a message before running analysis.');
      return;
    }
    setValidationError(null);
    onAnalyze();
  };

  return (
    <form onSubmit={handleSubmit} className="message-input-form" noValidate>
      <div className="card-header-bar">
        <div className="card-title-group">
          <span className="step-indicator-badge" aria-hidden="true">2</span>
          <h2>
            <label htmlFor="message-text" className="card-title-label">
              Paste the message you received
            </label>
          </h2>
        </div>
      </div>

      <div className="input-textarea-wrapper">
        <textarea
          id="message-text"
          name="messageText"
          className="message-textarea"
          rows={5}
          value={messageText}
          onChange={(e) => {
            onChangeText(e.target.value);
            if (validationError && e.target.value.trim().length > 0) {
              setValidationError(null);
            }
          }}
          placeholder="Paste SMS, WhatsApp text, email, or digital payment alert here... (e.g. 'Your ₹2,000 refund is ready. Pay a fee of ₹199 to claim it.')"
          aria-describedby={validationError ? 'message-validation-error textarea-privacy-note' : 'textarea-privacy-note'}
          aria-invalid={validationError ? 'true' : 'false'}
        />
        <div className="textarea-footer-meta">
          <span id="textarea-privacy-note" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Lock size={12} aria-hidden="true" /> Evaluated locally in-memory. Zero network requests.
          </span>
          <span>{charCount} characters</span>
        </div>

        {validationError && (
          <div id="message-validation-error" role="alert" className="validation-error-box">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}
      </div>

      <div className="action-buttons-group">
        <button
          type="submit"
          className="btn-primary"
          disabled={isAnalyzing}
          aria-label="Analyse message for intent mismatch and scam indicators"
        >
          <Search size={18} aria-hidden="true" />
          <span>{isAnalyzing ? 'Analyzing Message...' : 'Analyse Message'}</span>
        </button>

        {messageText.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setValidationError(null);
              onClear();
            }}
            aria-label="Clear message input"
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>
    </form>
  );
};
