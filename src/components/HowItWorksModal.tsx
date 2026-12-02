import React from 'react';
import { CheckCircle, ArrowRight, Lightbulb } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({ isOpen, onClose }) => {
  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      titleId="how-it-works-title"
      title={
        <>
          <Lightbulb size={20} style={{ color: '#60a5fa' }} aria-hidden="true" />
          <span>How TrustPause Works</span>
        </>
      }
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          color: 'var(--text-secondary)',
          fontSize: '0.9rem',
          lineHeight: 1.6,
        }}
      >
        <p>
          Many mobile and email security checks focus primarily on{' '}
          <strong>URL blocklists</strong> and <strong>sender reputation</strong>. When scammers use
          fresh links, plain-text SMS messages, or direct payment requests, checking the link alone
          may not reveal why the request is dangerous.
        </p>

        <div
          style={{
            backgroundColor: 'var(--bg-secondary)',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#93c5fd', marginBottom: '6px' }}>
            The Intent-Mismatch Principle
          </h3>
          <p>
            Digital payment fraud often succeeds because of a <strong>contradiction</strong> between
            what you intend to do and what the message instructs you to do.
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '8px',
              color: 'var(--text-primary)',
              fontWeight: 600,
            }}
          >
            <span style={{ color: '#93c5fd' }}>Your Goal: Receive Money</span>
            <ArrowRight size={16} aria-hidden="true" />
            <span style={{ color: '#f87171' }}>Message Asks: Approve Payment / Pay Fee</span>
          </div>
        </div>

        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.5rem' }}>
          Multi-Layered Detection Engine
        </h3>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <CheckCircle size={16} style={{ color: '#3b82f6', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>Linguistic Context Parser:</strong> Distinguishes imperative demands from
              safety advisories (e.g. &ldquo;Never share your OTP&rdquo;), hypothetical examples, and
              reported narratives.
            </span>
          </li>
          <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <CheckCircle size={16} style={{ color: '#3b82f6', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>Indian Payment Safety Rules:</strong> Integrates NPCI and RBI payment principles—such
              as never needing a UPI PIN or QR scan to receive funds.
            </span>
          </li>
          <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <CheckCircle size={16} style={{ color: '#3b82f6', marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>100% In-Browser Privacy:</strong> Text never leaves your device. No cloud APIs,
              no telemetry, and zero remote logging.
            </span>
          </li>
        </ul>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem', marginTop: '0.5rem' }}>
          <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onClose}>
            Got It, Continue to Workspace
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
