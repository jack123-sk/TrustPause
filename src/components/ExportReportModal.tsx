import React, { useState } from 'react';
import { AnalysisResult } from '../types';
import { redactSecrets } from '../engine/privacyScanner';
import { Copy, Check, Printer } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: AnalysisResult;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  result,
}) => {
  const [copied, setCopied] = useState(false);

  const generateMarkdownReport = (): string => {
    const timestamp = new Date().toISOString();
    return `# TrustPause Security Analysis Report
Generated: ${timestamp}
Risk Level: ${result.overallRisk} (Heuristic Score: ${result.riskScore}/100)
Confidence: ${result.confidenceAssessment}

## 1. Intention & Action Comparison
- Stated User Goal: ${result.selectedIntent}
- Mismatch Status: ${result.intentMismatchStatus}
- Assessment: ${result.primaryMismatchTitle}
- Finding: ${result.primaryMismatchExplanation}

## 2. Detected Actions Requested by Message
${
  result.detectedActions.length > 0
    ? result.detectedActions
        .map((a) => `- ${a.label}: "${redactSecrets(a.matchedSnippet)}" (${a.explanation})`)
        .join('\n')
    : '- No specific imperative actions requested'
}

## 3. Warning Indicators Detected
${
  result.detectedIndicators.length > 0
    ? result.detectedIndicators
        .map(
          (i) =>
            `- [${i.severity}] ${i.name}: "${redactSecrets(i.matchedSnippet)}" - ${i.explanation}`
        )
        .join('\n')
    : '- No major warning indicators detected'
}

## 4. Destination Link Inspection
${
  result.extractedUrls.length > 0
    ? result.extractedUrls
        .map(
          (u) =>
            `- ${u.raw} [${u.hostname}, ${u.protocol}] (Shortener: ${u.isShortener}, Suspicious Pattern: ${u.isSuspiciousPattern})`
        )
        .join('\n')
    : '- No external URLs detected'
}

## 5. Recommended Next Steps
${result.recommendedNextSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}

## 6. Limitations & Privacy Notice
- ${result.heuristicNote}
- ${result.disclaimer}
- Full raw message text is intentionally omitted from this exported report, and detected secrets are redacted.
`;
  };

  const reportText = generateMarkdownReport();

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(reportText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      titleId="export-report-title"
      title={<span>Security Analysis Audit Report</span>}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          This report summarizes your intention comparison, detected indicators, recommendations, and
          limitations without including the full pasted message or unredacted secrets.
        </p>

        <label htmlFor="export-report-preview" className="sr-only">
          Exported Markdown Security Report
        </label>
        <textarea
          id="export-report-preview"
          readOnly
          className="message-textarea"
          rows={10}
          value={reportText}
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78rem',
            backgroundColor: 'var(--bg-primary)',
          }}
        />

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={handleCopy}
            style={{ flex: 1 }}
          >
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Markdown Report'}</span>
          </button>

          <button type="button" className="btn-secondary" onClick={handlePrint}>
            <Printer size={16} aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
