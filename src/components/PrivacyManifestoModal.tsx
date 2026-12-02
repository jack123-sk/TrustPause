import React from 'react';
import { Lock, ShieldCheck, CheckCircle } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface PrivacyManifestoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyManifestoModal: React.FC<PrivacyManifestoModalProps> = ({
  isOpen,
  onClose,
}) => {
  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      titleId="privacy-manifesto-title"
      title={
        <>
          <Lock size={20} style={{ color: '#10b981' }} aria-hidden="true" />
          <span>Privacy &amp; Limitations</span>
        </>
      }
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          color: 'var(--text-secondary)',
          fontSize: '0.88rem',
          lineHeight: 1.6,
        }}
      >
        <p>
          When checking suspicious messages, people often paste sensitive text—such as transaction
          amounts, phone numbers, or partial account references. TrustPause treats message privacy
          as a core design requirement.
        </p>

        <div
          style={{
            backgroundColor: 'rgba(6, 78, 59, 0.25)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: 700,
              color: '#34d399',
              marginBottom: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <ShieldCheck size={18} aria-hidden="true" />
            <span>Local In-Browser Execution</span>
          </h3>
          <p style={{ color: '#d1fae5' }}>
            TrustPause performs 100% of its text evaluation, URL parsing, and intent matching{' '}
            <strong>locally in your web browser</strong>. Nothing you paste is uploaded to a server
            or external AI service.
          </p>
        </div>

        <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Privacy Controls &amp; Prototype Boundaries
        </h3>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <CheckCircle size={16} style={{ color: '#10b981', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>Zero Persistence by Default:</strong> Messages and analysis history are not
              written to LocalStorage, IndexedDB, cookies, or remote logs. Clearing or refreshing
              erases everything.
            </span>
          </li>
          <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <CheckCircle size={16} style={{ color: '#10b981', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>Automatic Secret Redaction:</strong> Potential OTPs, PINs, passwords, and
              card numbers are masked in displayed evidence snippets and exported reports.
            </span>
          </li>
          <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <CheckCircle size={16} style={{ color: '#10b981', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>Honest Limitations:</strong> TrustPause uses deterministic English-language
              rules. It does not check live domain reputation or verify sender identity, and an
              unflagged message is never guaranteed safe.
            </span>
          </li>
        </ul>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onClose}>
            Acknowledge &amp; Close
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
