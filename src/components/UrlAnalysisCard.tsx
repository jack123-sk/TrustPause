import React from 'react';
import { ExtractedUrl } from '../types';
import { Link2, AlertCircle } from 'lucide-react';

interface UrlAnalysisCardProps {
  urls: ExtractedUrl[];
}

export const UrlAnalysisCard: React.FC<UrlAnalysisCardProps> = ({ urls }) => {
  if (urls.length === 0) return null;

  return (
    <div className="evidence-section">
      <div className="section-subhead">
        <span>Extracted Destination Link Analysis ({urls.length})</span>
        <Link2 size={14} aria-hidden="true" />
      </div>

      <div className="evidence-items-list">
        {urls.map((u, idx) => (
          <div key={idx} className="evidence-item-card">
            <div className="evidence-card-top">
              <span className="evidence-indicator-name" style={{ fontFamily: 'var(--font-mono)' }}>
                {u.hostname}
              </span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <span className="severity-pill LOW" style={{ borderColor: 'var(--border-medium)', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                  {u.protocol}
                </span>
                {u.isIdn && (
                  <span className="severity-pill HIGH">IDN / PUNYCODE</span>
                )}
                <span
                  className={`severity-pill ${
                    u.isShortener || u.isIpAddress || u.isIdn || u.isSuspiciousPattern
                      ? 'HIGH'
                      : 'LOW'
                  }`}
                >
                  {u.isShortener
                    ? 'SHORTENED LINK'
                    : u.isIpAddress
                    ? 'RAW IP HOST'
                    : u.isFictionalDemo
                    ? 'DEMO LINK'
                    : u.isSuspiciousPattern
                    ? 'SUSPICIOUS PATTERN'
                    : 'UNVERIFIED URL'}
                </span>
              </div>
            </div>

            <div className="evidence-matched-snippet" style={{ color: '#93c5fd' }}>
              {u.raw}
            </div>

            {u.note && (
              <p className="evidence-explanation" style={{ color: '#fef08a' }}>
                <AlertCircle size={13} style={{ display: 'inline', marginRight: '4px' }} aria-hidden="true" />
                {u.note}
              </p>
            )}

            <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '4px' }}>
              Safety note: TrustPause inspects URL text patterns locally, never loads external websites,
              and cannot establish the reputation or safety of a domain from its text alone.
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
