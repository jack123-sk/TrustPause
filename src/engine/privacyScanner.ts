/**
 * Privacy Scanner and Secret Redaction
 * Ensures sensitive user data (OTPs, PINs, passwords, card numbers) are detected and redacted.
 * Analysis is strictly in-memory and ephemeral.
 */

import { PrivacyDetection } from '../types';

const CARD_NUMBER_REGEX = /\b(?:\d{4}[-\s]?){3}\d{4}\b/g;
const OTP_CONTEXT_VALUE_REGEX =
  /\b(?:otp|one[- ]time\s+(?:password|passcode)|verification\s+code|pin|mpin|cvv)\b(?:\s*(?:is|:|=|-))?\s*(\d{3,8})\b/i;
const LEADING_OTP_CONTEXT_REGEX =
  /\b(\d{4,8})\s+(?:is\s+(?:your|the)\s+)?(?:otp|verification\s+code|pin)\b/i;
const PASSWORD_VALUE_REGEX = /\b(?:password|passcode)\s*(?:is|:|=)\s*([^\s.,;]{3,})/i;

/**
 * Scans text for likely secrets and returns detection flags and notice.
 */
export function scanPrivacy(text: string): PrivacyDetection {
  if (!text) {
    return {
      containsPotentialOtp: false,
      containsPotentialCard: false,
      containsPotentialPassword: false,
    };
  }

  const hasCard = CARD_NUMBER_REGEX.test(text);
  const hasPotentialOtp =
    OTP_CONTEXT_VALUE_REGEX.test(text) || LEADING_OTP_CONTEXT_REGEX.test(text);
  const hasPotentialPassword = PASSWORD_VALUE_REGEX.test(text);

  let maskedSnippetNotice: string | undefined;
  if (hasPotentialOtp || hasCard || hasPotentialPassword) {
    maskedSnippetNotice =
      'Potential sensitive credentials (OTP, PIN, password, or card number) were detected in this text. TrustPause processes everything locally in ephemeral browser memory and masks detected values in findings and exports.';
  }

  return {
    containsPotentialOtp: hasPotentialOtp,
    containsPotentialCard: hasCard,
    containsPotentialPassword: hasPotentialPassword,
    maskedSnippetNotice,
  };
}

/**
 * Redacts secrets from snippets before rendering in the UI or exporting reports.
 */
export function redactSecrets(snippet: string): string {
  if (!snippet) return '';

  return snippet
    // Mask potential 16-digit card numbers: 1234-5678-9012-3456 -> [CARD: ****-****-****-3456]
    .replace(CARD_NUMBER_REGEX, (match) => {
      const clean = match.replace(/[-\s]/g, '');
      const last4 = clean.slice(-4);
      return `[CARD: ****-****-****-${last4}]`;
    })
    // Mask OTPs/PINs/CVVs following a label (e.g. "OTP: 489123", "OTP is 489123")
    .replace(
      /\b(otp|one[- ]time\s+(?:password|passcode)|verification\s+code|pin|mpin|cvv)(\s*(?:is|:|=|-)\s*|\s+)(\d{3,8})\b/gi,
      (_full, prefix, sep) => `${prefix}${sep}[PROTECTED-CODE-REDACTED]`
    )
    // Mask leading OTPs (e.g. "489123 is your OTP")
    .replace(
      /\b(\d{4,8})(\s+(?:is\s+(?:your|the)\s+)?(?:otp|verification\s+code|pin))\b/gi,
      (_full, _code, suffix) => `[PROTECTED-CODE-REDACTED]${suffix}`
    )
    // Mask explicit password values
    .replace(
      /\b(password|passcode)(\s*(?:is|:|=)\s*)([^\s.,;]{3,})/gi,
      (_full, prefix, sep) => `${prefix}${sep}[PASSWORD-REDACTED]`
    );
}
