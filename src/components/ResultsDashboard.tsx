import React from 'react';
import { AnalysisResult } from '../types';
import { MismatchHeroCard } from './MismatchHeroCard';
import { EvidenceList } from './EvidenceList';
import { UrlAnalysisCard } from './UrlAnalysisCard';
import { SafetyRecommendations } from './SafetyRecommendations';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Download,
  Clock,
  Lock,
  BarChart3,
} from 'lucide-react';

interface ResultsDashboardProps {
  result: AnalysisResult;
  onOpenExport: () => void;
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  result,
  onOpenExport,
}) => {
  const getBannerDetails = () => {
    switch (result.overallRisk) {
      case 'CRITICAL':
        return {
          icon: <ShieldAlert size={22} aria-hidden="true" />,
          title: 'CRITICAL WARNING',
          subtext:
            'The message requests an especially dangerous action (disclosing OTP/password, remote access, or UPI PIN trap).',
        };
      case 'HIGH':
        return {
          icon: <AlertTriangle size={22} aria-hidden="true" />,
          title: 'HIGH RISK',
          subtext: 'The message contains strong indicators of a potentially harmful request or intent contradiction.',
        };
      case 'CAUTION':
        return {
          icon: <AlertCircle size={22} aria-hidden="true" />,
          title: 'CAUTION',
          subtext: 'One or more indicators or actions require independent verification before acting.',
        };
      case 'LOW':
      default:
        return {
          icon: <CheckCircle size={22} aria-hidden="true" />,
          title: 'LOW RISK INDICATORS',
          subtext: 'No major warning indicators were detected by the current checks. Sender authenticity is unverified.',
        };
    }
  };

  const banner = getBannerDetails();

  return (
    <section
      className="card-panel results-panel"
      aria-label="Analysis Results"
      aria-live="polite"
    >
      <div className="card-header-bar">
        <div className="card-title-group">
          <span className="step-indicator-badge" aria-hidden="true">3</span>
          <h2>Analysis Findings &amp; Risk Evaluation</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-dim)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Clock size={12} aria-hidden="true" /> {result.processingTimeMs}ms local
          </span>

          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            onClick={onOpenExport}
            aria-label="Export or Print Analysis Report"
          >
            <Download size={14} aria-hidden="true" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Top Level Risk Banner */}
      <div className={`risk-banner ${result.overallRisk}`} role="status">
        <div className="risk-badge-headline">
          <div className="risk-badge-icon">{banner.icon}</div>
          <div className="risk-badge-text">
            <div className="level-name">{banner.title}</div>
            <div className="level-subtext">{banner.subtext}</div>
          </div>
        </div>

        <div className="risk-score-display" title="Deterministic Heuristic Risk Score (0-100)">
          <span className="risk-score-num">{result.riskScore}</span>
          <span className="risk-score-denom">/100 heuristic</span>
        </div>
      </div>

      {/* Privacy Reminder when likely secret is detected */}
      {result.privacyDetection.maskedSnippetNotice && (
        <div className="privacy-alert-box" role="note">
          <Lock size={16} style={{ flexShrink: 0, marginTop: '2px', color: '#34d399' }} aria-hidden="true" />
          <div>
            <strong>Privacy Protection Active:</strong> {result.privacyDetection.maskedSnippetNotice}
          </div>
        </div>
      )}

      {/* Intent Mismatch Hero Card */}
      <MismatchHeroCard result={result} />

      {/* Evidence & Warning Indicators */}
      <EvidenceList
        indicators={result.detectedIndicators}
        negatedAdvisories={result.negatedAdvisoriesDetected}
      />

      {/* URL Inspection if applicable */}
      <UrlAnalysisCard urls={result.extractedUrls} />

      {/* Transparent Risk Scoring & Confidence */}
      <div className="score-breakdown-box">
        <div className="section-subhead" style={{ marginBottom: '8px' }}>
          <span>Scoring Breakdown &amp; Confidence</span>
          <BarChart3 size={14} aria-hidden="true" />
        </div>

        {result.scoreFactors.length > 0 ? (
          <ul className="score-factors-list">
            {result.scoreFactors.map((factor, idx) => (
              <li key={idx} className="score-factor-row">
                <span>{factor.label}</span>
                <span className="score-factor-points">+{factor.points}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            No risk-increasing indicators or contradictions contributed points.
          </p>
        )}

        <p className="score-confidence-line">
          <strong>Assessment Confidence:</strong> {result.confidenceAssessment}
        </p>
        <p className="score-heuristic-note">{result.heuristicNote}</p>
      </div>

      {/* Tailored Safety Steps */}
      <SafetyRecommendations
        steps={result.recommendedNextSteps}
        disclaimer={result.disclaimer}
      />
    </section>
  );
};
