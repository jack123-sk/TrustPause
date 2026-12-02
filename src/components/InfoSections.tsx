import React from 'react';
import { ShieldCheck, Compass, Lock } from 'lucide-react';

/**
 * On-page informational sections covering About TrustPause, How It Works,
 * and Privacy & Limitations below the main interactive workspace.
 */
export const InfoSections: React.FC = () => {
  return (
    <section className="info-sections-wrapper" aria-label="About TrustPause, How It Works, and Privacy">
      <div className="info-sections-grid">
        <article className="info-section-card" id="about-trustpause">
          <div className="info-card-header">
            <ShieldCheck size={18} style={{ color: '#60a5fa' }} aria-hidden="true" />
            <h2>About TrustPause</h2>
          </div>
          <p>
            TrustPause is a human-centred digital payment safety prototype built for the Times of India
            competition. Many scams succeed when a user’s goal (such as receiving a refund) is exploited
            by a message demanding the opposite action (such as approving a payment or paying a fee).
          </p>
        </article>

        <article className="info-section-card" id="how-it-works">
          <div className="info-card-header">
            <Compass size={18} style={{ color: '#60a5fa' }} aria-hidden="true" />
            <h2>How It Works</h2>
          </div>
          <p>
            TrustPause runs a deterministic, modular rule engine: it parses sentence context (separating
            imperative commands from advisories and past stories), extracts requested actions, compares
            them against your declared intention, inspects URL text patterns, and explains why any
            detected contradiction or pressure tactic matters.
          </p>
        </article>

        <article className="info-section-card" id="privacy-limitations">
          <div className="info-card-header">
            <Lock size={18} style={{ color: '#34d399' }} aria-hidden="true" />
            <h2>Privacy &amp; Limitations</h2>
          </div>
          <p>
            All analysis executes locally in ephemeral browser memory—no pasted messages are uploaded,
            tracked, or stored in LocalStorage. TrustPause currently supports English text rules,
            cannot verify sender identity or live domain reputation, and never guarantees that an
            unflagged message is safe.
          </p>
        </article>
      </div>
    </section>
  );
};
