/**
 * Scam Indicator Detection Modules
 * Evaluates contextual evidence across multiple fraud vectors.
 * Incorporates linguistic context to prevent false alarms on advisories, hypotheticals, or receipts.
 */

import { ScamIndicator, ExtractedUrl } from '../types';
import { MessageContext, isClauseImperative } from './contextParser';

export interface IndicatorRule {
  id: string;
  category: ScamIndicator['category'];
  name: string;
  severity: ScamIndicator['severity'];
  scoreContribution: number;
  explanation: string;
  whyItMatters: string;
  matcher: (text: string, context: MessageContext, urls: ExtractedUrl[]) => string | null;
}

const CURRENCY_AMOUNT = '(?:(?:₹|rs\\.?|inr|\\$)\\s*[\\d,]+(?:\\.\\d+)?)';

function matchImperativePatterns(
  text: string,
  context: MessageContext,
  patterns: RegExp[]
): string | null {
  for (const p of patterns) {
    const match = text.match(p);
    if (match && isClauseImperative(match[0], context)) {
      return match[0];
    }
  }
  return null;
}

export const SCAM_INDICATOR_RULES: IndicatorRule[] = [
  // 1. CRITICAL: Request to Share OTP, Passwords, or CVV
  {
    id: 'req-share-otp',
    category: 'OTP_OR_CREDENTIAL_THEFT',
    name: 'Request to Disclose OTP, Password, or Secret',
    severity: 'CRITICAL',
    scoreContribution: 40,
    explanation:
      'The message explicitly requests that you share an OTP, verification code, password, or card CVV.',
    whyItMatters:
      'One-Time Passwords (OTPs) and passwords authenticate debits and account access. Legitimate banks and support representatives will NEVER ask you to disclose them.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\b(?:share|send|provide|give|tell|enter|forward|disclose|reveal)\s+(?:the\s+|your\s+)?(?:netbanking\s+|account\s+|upi\s+|atm\s+)?(?:otp|one[- ]time\s+password|passcode|password|mpin|cvv)\b/i,
        /\botp\s+(?:you\s+received\s+)?with\s+(?:our\s+)?(?:agent|executive|support|caller|me)\b/i,
        /\bshare\s+the\s+(?:verification\s+)?code\b/i,
        /\bforward\s+(?:the\s+)?(?:otp|code|sms)\b/i,
      ]),
  },

  // 2. CRITICAL: Remote Access / Screen-Sharing Application Request
  {
    id: 'req-remote-access',
    category: 'REMOTE_ACCESS_OR_MALWARE',
    name: 'Remote Access / Screen-Sharing Request',
    severity: 'CRITICAL',
    scoreContribution: 38,
    explanation:
      'The message instructs you to install remote-support tools (e.g. AnyDesk, TeamViewer, QuickSupport) or disclose an access code.',
    whyItMatters:
      'Granting remote screen access allows an attacker to control your device, observe live OTPs, and initiate financial transfers without your realization.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\b(?:install|download)\s+(?:this\s+|the\s+)?remote[- ]support\s+app(?:lication)?\b/i,
        /\bshare\s+(?:the\s+|your\s+)?access\s+code\b/i,
        /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s+share)\b/i,
        /\bgive\s+(?:the\s+)?caller\s+control(?:\s+of\s+your\s+phone)?\b/i,
        /\bconnect\s+to\s+remote\s+session\b/i,
      ]),
  },

  // 3. CRITICAL: UPI PIN / QR / Collect Approval Trap to Receive Money
  {
    id: 'req-upi-pin-receive',
    category: 'UPI_PIN_OR_COLLECT_TRAP',
    name: 'UPI PIN / Approval Trap to Receive Money',
    severity: 'CRITICAL',
    scoreContribution: 40,
    explanation:
      'The message asks you to enter your UPI PIN, scan a QR code, or approve a payment request in order to "receive" funds.',
    whyItMatters:
      "In India's UPI architecture (NPCI), entering your UPI PIN always DEBITS money from your account. You NEVER need to enter a UPI PIN or accept a collect request to receive money.",
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\benter\s+(?:your\s+)?upi\s+pin\s+to\s+(?:receive|claim|get)\b/i,
        /\bscan\s+(?:this\s+|the\s+)?qr\s+(?:code\s+)?to\s+(?:receive|get|claim)\b/i,
        /\bapprove\s+(?:the\s+)?(?:collect\s+request|payment)\s+to\s+(?:receive|get|claim)\b/i,
        /\benter\s+pin\s+for\s+refund\b/i,
      ]),
  },

  // 4. HIGH: Fake Refund Claim Coupled With Action Demand
  {
    id: 'ind-fake-refund-claim',
    category: 'FAKE_REFUND_CLAIM',
    name: 'Refund Claim Coupled With Action Demand',
    severity: 'HIGH',
    scoreContribution: 22,
    explanation:
      'The message promises a refund while asking you to click a link, pay a fee, or approve a payment.',
    whyItMatters:
      'Genuine merchant and bank refunds are credited automatically to your original payment method—they never require approving a payment or clicking unverified links.',
    matcher: (text, context) => {
      if (context.isEntirelyInformational) return null;
      const refundClaim = text.match(/\b(?:refund\s+is\s+ready|claim\s+your\s+refund|release\s+your\s+refund|pending\s+refund)\b/i);
      const actionDemand = text.match(/\b(?:pay|approve|click|tap|enter\s+(?:your\s+)?upi\s+pin|scan\s+qr)\b/i);
      if (refundClaim && actionDemand && isClauseImperative(actionDemand[0], context)) {
        return refundClaim[0];
      }
      return null;
    },
  },

  // 5. HIGH: Advance Fee / Processing Charge Request
  {
    id: 'req-advance-fee',
    category: 'ADVANCE_FEE_OR_FAKE_PRIZE',
    name: 'Advance Fee / Processing Charge Demand',
    severity: 'HIGH',
    scoreContribution: 25,
    explanation:
      'The message demands an upfront payment or processing charge to release a larger payment, refund, loan, or prize.',
    whyItMatters:
      'Advance-fee fraud relies on promising a lucrative payout once a small administrative or clearance fee is paid. Once paid, the fraudster disappears.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        new RegExp(
          `\\bpay\\s+(?:a\\s+|an\\s+)?(?:processing\\s+fee|processing\\s+charge|refundable\\s+deposit|clearance\\s+fee|service\\s+charge|registration\\s+fee)\\s+of\\s+${CURRENCY_AMOUNT}`,
          'i'
        ),
        new RegExp(
          `\\bpay\\s+${CURRENCY_AMOUNT}\\s+(?:as\\s+(?:a\\s+)?)?(?:processing\\s+charge|processing\\s+fee|charge|fee|deposit)\\s+to\\s+(?:claim|receive|get|unlock|release)`,
          'i'
        ),
        new RegExp(
          `\\bpay\\s+${CURRENCY_AMOUNT}\\s+to\\s+(?:release|unlock|receive|claim)\\s+(?:your\\s+)?(?:refund|prize|money|reward|loan)`,
          'i'
        ),
      ]),
  },

  // 6. HIGH: Lottery or Unsolicited Prize Claim
  {
    id: 'ind-fake-prize',
    category: 'ADVANCE_FEE_OR_FAKE_PRIZE',
    name: 'Unsolicited Prize / Lottery Claim',
    severity: 'HIGH',
    scoreContribution: 22,
    explanation:
      'The message claims you have won a substantial sum of money or lottery prize without any prior contest participation.',
    whyItMatters:
      'Legitimate organizations and government lotteries do not inform winners via random SMS or WhatsApp messages requiring immediate action.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        new RegExp(`\\bcongratulations!?\\s+you\\s+have\\s+won\\s+${CURRENCY_AMOUNT}`, 'i'),
        /\byou\s+have\s+won\s+(?:the\s+|a\s+)?(?:lottery|lucky\s+draw|cash\s+prize|jackpot)\b/i,
        /\byou\s+(?:are|have\s+been)\s+selected\s+for\s+(?:a\s+)?cash\s+(?:reward|prize)\b/i,
      ]),
  },

  // 7. HIGH: Account Suspension / Utility Disconnection Threat
  {
    id: 'ind-suspension-threat',
    category: 'ACCOUNT_SUSPENSION_OR_THREAT',
    name: 'Account Suspension or Disconnection Threat',
    severity: 'HIGH',
    scoreContribution: 24,
    explanation:
      'The message creates fear by threatening imminent account suspension, KYC termination, or service stoppage.',
    whyItMatters:
      'Urgent threats induce psychological panic, prompting victims to act impulsively before independently verifying the claim with their bank or utility provider.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\b(?:bank\s+)?account\s+will\s+be\s+(?:blocked|suspended|deactivated|closed|frozen)\b/i,
        /\belectricity\s+(?:connection\s+)?will\s+be\s+(?:disconnected|cut\s+off)\b/i,
        /\bkyc\s+(?:is\s+|has\s+)?expired\b/i,
        /\bpan\s+card\s+(?:is\s+)?not\s+updated\b/i,
        /\bsim\s+(?:card\s+)?will\s+be\s+(?:blocked|deactivated|suspended)\b/i,
      ]),
  },

  // 8. HIGH: Pressure to Avoid Independent Verification
  {
    id: 'ind-avoid-verification',
    category: 'AVOID_VERIFICATION',
    name: 'Pressure to Avoid Independent Verification',
    severity: 'HIGH',
    scoreContribution: 22,
    explanation:
      'The sender explicitly instructs you not to call, not to contact the branch, or to keep the transaction secret.',
    whyItMatters:
      'This tactic isolates the victim from colleagues, bank representatives, or family members who would instantly expose the deception.',
    matcher: (text, context) => {
      if (context.isUserNarrative) return null;
      const patterns = [
        /\bdo\s+not\s+call\s+me\b/i,
        /\bdon'?t\s+call\s+me\b/i,
        /\bdo\s+not\s+(?:contact|visit|call)\s+(?:the\s+)?(?:branch|bank|anyone)\b/i,
        /\bkeep\s+this\s+(?:strictly\s+)?(?:confidential|secret)\b/i,
        /\bdo\s+not\s+discuss\s+with\s+anyone\b/i,
      ];
      for (const p of patterns) {
        const match = text.match(p);
        if (match) return match[0];
      }
      return null;
    },
  },

  // 9. MEDIUM: Request to Move Conversation to Unfamiliar Channels
  {
    id: 'ind-channel-switch',
    category: 'CHANNEL_SWITCH',
    name: 'Request to Switch to Unverified Personal Channel',
    severity: 'MEDIUM',
    scoreContribution: 14,
    explanation:
      'The message urges you to reply only on WhatsApp, Telegram, or a personal mobile number outside official support channels.',
    whyItMatters:
      'Fraudsters push conversations onto private messaging apps or personal numbers to evade official bank/platform monitoring and dispute protections.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\breply\s+only\s+(?:on|via)\s+(?:whatsapp|telegram|this\s+number)\b/i,
        /\b(?:message|contact|chat\s+with)\s+(?:me|us)\s+(?:only\s+)?(?:on|via)\s+(?:whatsapp|telegram)\b/i,
      ]),
  },

  // 10. MEDIUM: High Urgency & Time Pressure
  {
    id: 'ind-artificial-urgency',
    category: 'URGENCY_OR_PRESSURE',
    name: 'Artificial Urgency and Tight Deadlines',
    severity: 'MEDIUM',
    scoreContribution: 15,
    explanation:
      'The message uses aggressive time-sensitive language urging you to act immediately or within minutes.',
    whyItMatters:
      'Creating a false sense of urgency prevents victims from taking a moment to think rationally, pause, or verify.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\b(?:within|in)\s+\d+\s+(?:minutes|mins|hours)\b/i,
        /\bimmediately\b/i,
        /\burgently\b/i,
        /\blast\s+chance\b/i,
        /\baction\s+required\s+now\b/i,
      ]),
  },

  // 11. HIGH: Authority / Executive / Law Enforcement Impersonation
  {
    id: 'ind-authority-impersonation',
    category: 'IMPERSONATION',
    name: 'Authority / Executive Impersonation',
    severity: 'HIGH',
    scoreContribution: 20,
    explanation:
      'The message claims to be sent by a workplace supervisor, executive, or law enforcement official.',
    whyItMatters:
      'Workplace and executive impersonation (CEO fraud) or fake law-enforcement threats exploit social hierarchy and fear to force fast compliance.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\bthis\s+is\s+your\s+(?:manager|boss|ceo|director|managing\s+director)\b/i,
        /\bi\s+am\s+your\s+(?:manager|supervisor)\b/i,
        /\bcalling\s+from\s+(?:the\s+)?(?:cbi|police|customs|cyber\s+crime\s+cell|ncb|ed)\b/i,
      ]),
  },

  // 12. MEDIUM: Bank, Government, Delivery, Employer, or Support Brand Reference
  {
    id: 'ind-brand-impersonation',
    category: 'IMPERSONATION',
    name: 'Institution, Delivery, Employer, or Support Claim',
    severity: 'MEDIUM',
    scoreContribution: 12,
    explanation:
      'The message claims to represent a bank, government department, delivery courier, employer, or customer-support desk alongside an action request.',
    whyItMatters:
      'Scammers impersonate trusted institutions, delivery couriers, or support teams to make fraudulent requests look routine.',
    matcher: (text, context) => {
      if (context.isEntirelyInformational) return null;
      return matchImperativePatterns(text, context, [
        /\b(?:sbi|state\s+bank|hdfc|icici|axis\s+bank|punjab\s+national\s+bank|pnb|rbi|npci)\b/i,
        /\b(?:income\s+tax\s+department|electricity\s+board|india\s+post|customs\s+department)\b/i,
        /\b(?:bluedart|dtdc|delhivery|fedex|ekart|courier\s+delivery|parcel\s+held)\b/i,
        /\b(?:hr\s+department|recruitment\s+team|customer\s+support\s+agent|support\s+agent|kyc\s+department)\b/i,
      ]);
    },
  },

  // 13. HIGH: Unusual Request for Sensitive Personal or Bank Info
  {
    id: 'ind-sensitive-personal-info',
    category: 'SENSITIVE_INFO_REQUEST',
    name: 'Request for Sensitive Personal or Banking Details',
    severity: 'HIGH',
    scoreContribution: 22,
    explanation:
      'The message asks you to submit Aadhaar, PAN, card details, bank account numbers, or sensitive personal data.',
    whyItMatters:
      'Sharing identity documents or bank/card numbers over SMS or unverified forms enables identity theft and unauthorized financial access.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\b(?:share|send|submit|enter|provide|update|upload)\s+(?:your\s+)?(?:aadhaar|pan|bank\s+account\s+number|account\s+details|debit\s+card|credit\s+card|card\s+number|date\s+of\s+birth)\b/i,
      ]),
  },

  // 14. HIGH: Suspicious URL or Phishing Link
  {
    id: 'ind-suspicious-url',
    category: 'SUSPICIOUS_LINK_OR_SHORTENER',
    name: 'Suspicious Destination Link or Shortener',
    severity: 'HIGH',
    scoreContribution: 20,
    explanation:
      'The message contains a shortened URL, an IP address, IDN lookalike, or a domain mimicking financial institutions.',
    whyItMatters:
      'Phishing websites replicate login screens, KYC update portals, and payment gateways to siphon credentials and financial details.',
    matcher: (_text, context, urls) => {
      if (context.isUserNarrative) return null;
      for (const u of urls) {
        if (u.isShortener || u.isIpAddress || u.isIdn || u.isSuspiciousPattern) {
          return `${u.raw} (${u.note || 'Suspicious structure'})`;
        }
        if (u.isFictionalDemo) {
          return `${u.raw} (Illustrative test domain)`;
        }
      }
      return null;
    },
  },

  // 15. HIGH: Request to Install APK or Unverified App
  {
    id: 'ind-apk-download',
    category: 'REMOTE_ACCESS_OR_MALWARE',
    name: 'Request to Sideload APK / Unverified App',
    severity: 'HIGH',
    scoreContribution: 25,
    explanation:
      'The message urges you to download or sideload an Android APK package or third-party executable.',
    whyItMatters:
      'Malicious APKs forwarded via WhatsApp or SMS routinely request SMS permissions to intercept incoming banking OTPs automatically.',
    matcher: (text, context) =>
      matchImperativePatterns(text, context, [
        /\b(?:download|install)\s+(?:the\s+|this\s+)?(?:apk|\.apk)\b/i,
        /\bdownload\s+(?:the\s+)?app\s+from\s+(?:this\s+)?link\b/i,
        /\binstall\s+(?:the\s+)?update\s+app\b/i,
      ]),
  },
];

/**
 * Evaluates the full suite of scam indicators against the message and its context.
 */
export function detectScamIndicators(
  text: string,
  context: MessageContext,
  urls: ExtractedUrl[]
): ScamIndicator[] {
  const indicators: ScamIndicator[] = [];
  const evaluatedIds = new Set<string>();

  for (const rule of SCAM_INDICATOR_RULES) {
    if (evaluatedIds.has(rule.id)) continue;

    const matchedSnippet = rule.matcher(text, context, urls);
    if (matchedSnippet) {
      evaluatedIds.add(rule.id);
      indicators.push({
        id: rule.id,
        category: rule.category,
        name: rule.name,
        severity: rule.severity,
        scoreContribution: rule.scoreContribution,
        matchedSnippet,
        explanation: rule.explanation,
        whyItMatters: rule.whyItMatters,
      });
    }
  }

  return indicators;
}
