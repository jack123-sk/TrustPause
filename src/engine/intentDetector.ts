/**
 * Intent-Mismatch Detection Engine
 * Compares the user's declared goal with the explicit actions requested by the message.
 * Incorporates Indian digital payment context (NPCI / UPI safety architecture).
 */

import {
  UserIntent,
  DetectedAction,
  IntentMismatchStatus,
  RequestedActionType,
} from '../types';
import { MessageContext, isClauseImperative } from './contextParser';

interface ActionRule {
  type: RequestedActionType;
  label: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  explanation: string;
  matcher: (text: string, context: MessageContext) => string | null;
}

const CURRENCY_AMOUNT = '(?:(?:₹|rs\\.?|inr|\\$)\\s*[\\d,]+(?:\\.\\d+)?)';

function matchFirstImperative(
  text: string,
  context: MessageContext,
  patterns: RegExp[]
): string | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && isClauseImperative(match[0], context)) {
      return match[0];
    }
  }
  return null;
}

export const ACTION_RULES: ActionRule[] = [
  // 1. Pay Fee / Processing Charge
  {
    type: 'PAY_FEE',
    label: 'Pay an Upfront Fee or Processing Charge',
    confidence: 'HIGH',
    explanation: 'The message instructs you to pay a fee, charge, or deposit.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:pay|deposit)\s+(?:a\s+|an\s+)?(?:processing\s+|clearance\s+|service\s+|registration\s+|refundable\s+)?(?:fee|charge|deposit|amount|cost|tax)\b/i,
        new RegExp(
          `\\bpay\\s+${CURRENCY_AMOUNT}\\s+(?:as\\s+(?:a\\s+)?)?(?:processing\\s+charge|processing\\s+fee|processing|charge|fee|deposit)?\\s*(?:to\\s+(?:receive|claim|release|unlock|get))?`,
          'i'
        ),
      ]),
  },

  // 2. Enter UPI PIN
  {
    type: 'ENTER_UPI_PIN',
    label: 'Enter Your UPI PIN',
    confidence: 'HIGH',
    explanation: 'The message instructs you to enter your UPI PIN, which authorizes an outgoing debit.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:enter|put|type|submit)\s+(?:your\s+)?(?:upi\s+)?pin\b/i,
      ]),
  },

  // 3. Scan Payment QR Code
  {
    type: 'SCAN_QR',
    label: 'Scan a Payment QR Code',
    confidence: 'HIGH',
    explanation: 'The message asks you to scan a QR code, which initiates an outgoing payment in UPI apps.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\bscan\s+(?:this\s+|the\s+)?(?:payment\s+)?qr(?:\s+code)?\b/i,
      ]),
  },

  // 4. Approve Payment / Collect Request
  {
    type: 'APPROVE_PAYMENT',
    label: 'Approve a Payment or Collect Request',
    confidence: 'HIGH',
    explanation:
      'The message asks you to approve or authorize an outgoing debit or UPI collect request.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:approve|accept|confirm|authorize)\s+(?:the\s+|this\s+)?(?:payment|transaction|debit|collect\s+request|request)\b/i,
      ]),
  },

  // 5. Transfer Money
  {
    type: 'TRANSFER_MONEY',
    label: 'Transfer or Send Money',
    confidence: 'HIGH',
    explanation:
      'The message requests that you transfer funds or remit money to an account or UPI ID.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        new RegExp(
          `\\b(?:transfer|remit|send|pay)\\s+${CURRENCY_AMOUNT}\\s+(?:to|via|immediately|urgently|now)\\b`,
          'i'
        ),
        /\b(?:transfer|remit|send)\s+(?:the\s+)?(?:money|funds|amount)\s+(?:to|via|immediately)\b/i,
      ]),
  },

  // 6. Share OTP / Verification Code
  {
    type: 'SHARE_OTP',
    label: 'Disclose OTP or Verification Code',
    confidence: 'HIGH',
    explanation: 'The message explicitly requests that you share an OTP or security passcode.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:share|send|provide|give|tell|forward|disclose|read)\s+(?:the\s+|your\s+)?(?:otp|one[- ]time\s+password|verification\s+code|passcode|code)\b/i,
        /\botp\s+(?:you\s+received\s+)?with\s+(?:our\s+)?(?:agent|executive|support|caller|me)\b/i,
      ]),
  },

  // 7. Reveal Password / Banking PIN / CVV
  {
    type: 'REVEAL_PASSWORD',
    label: 'Reveal Password, PIN, or CVV',
    confidence: 'HIGH',
    explanation: 'The message asks you to share or enter a password, ATM PIN, or card CVV.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:share|send|reveal|enter|provide|give|tell|confirm)\s+(?:your\s+|the\s+)?(?:netbanking\s+|account\s+|upi\s+|atm\s+)?(?:password|passcode|mpin|cvv)\b/i,
      ]),
  },

  // 8. Enter Bank or Card Details
  {
    type: 'ENTER_BANK_DETAILS',
    label: 'Enter Bank Account or Card Details',
    confidence: 'HIGH',
    explanation: 'The message asks you to enter bank account numbers, IFSC codes, or card details.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:enter|submit|provide|update|share|fill)\s+(?:your\s+)?(?:bank\s+(?:account\s+)?details|account\s+number|debit\s+card|credit\s+card|card\s+details|ifsc)\b/i,
      ]),
  },

  // 9. Grant Remote Access / Screen Sharing
  {
    type: 'GRANT_REMOTE_ACCESS',
    label: 'Install Remote Tool or Share Access Code',
    confidence: 'HIGH',
    explanation:
      'The message instructs you to install remote support apps or disclose screen-sharing credentials.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:install|download)\s+(?:this\s+|the\s+)?remote[- ]support\s+app(?:lication)?\b/i,
        /\bshare\s+(?:the\s+|your\s+)?access\s+code\b/i,
        /\bgive\s+(?:the\s+)?caller\s+control\b/i,
        /\b(?:install|download|open)\s+(?:anydesk|teamviewer|quicksupport|rustdesk)\b/i,
      ]),
  },

  // 10. Install Application / APK
  {
    type: 'INSTALL_APP',
    label: 'Install Application or APK File',
    confidence: 'HIGH',
    explanation: 'The message requests installing an app or APK file from a link or message.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:install|download)\s+(?:this|the)?\s*(?:app|application|apk|\.apk)\b/i,
      ]),
  },

  // 11. Approve Login Request
  {
    type: 'APPROVE_LOGIN',
    label: 'Approve a Login or Device Request',
    confidence: 'HIGH',
    explanation: 'The message asks you to approve or confirm an account login or new device sign-in.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:approve|accept|confirm|authorize)\s+(?:the\s+|this\s+)?(?:login|sign[- ]?in|device\s+access)\b/i,
      ]),
  },

  // 12. Click Link
  {
    type: 'CLICK_LINK',
    label: 'Click or Open an External Link',
    confidence: 'HIGH',
    explanation: 'The message instructs you to click an embedded link or visit a website.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:click|open|tap|visit|follow)\s+(?:the|this|our|below)?\s*(?:link|url|website|portal)\b/i,
        /\busing\s+the\s+link\s+below\b/i,
      ]),
  },

  // 13. Download Attachment
  {
    type: 'DOWNLOAD_ATTACHMENT',
    label: 'Download or Open an Attachment',
    confidence: 'MEDIUM',
    explanation: 'The message asks you to download or open an attached file or document.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:download|open|view)\s+(?:the\s+|this\s+)?(?:attached|attachment|invoice|document|file|\.pdf|\.zip)\b/i,
      ]),
  },

  // 14. Contact Supplied Phone Number
  {
    type: 'CONTACT_PHONE',
    label: 'Call or Message a Supplied Phone Number',
    confidence: 'MEDIUM',
    explanation: 'The message instructs you to call or message a specific phone number provided in the text.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:call|contact|dial|whatsapp|message)\s+(?:us\s+|now\s+)?(?:on|at)?\s*(?:\+?\d[\d\s-]{7,}\d|this\s+(?:number|helpline))\b/i,
      ]),
  },

  // 15. Share Personal Information (Aadhaar, PAN, KYC)
  {
    type: 'SHARE_PERSONAL_INFO',
    label: 'Share Personal Identity Details (PAN / Aadhaar / KYC)',
    confidence: 'MEDIUM',
    explanation: 'The message asks for sensitive identity documents or personal details.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\b(?:share|send|provide|submit|upload|update)\s+(?:your\s+)?(?:aadhaar|pan|date\s+of\s+birth|dob|personal\s+details|kyc\s+documents?)\b/i,
      ]),
  },

  // 16. Verify Account / Details
  {
    type: 'VERIFY_ACCOUNT',
    label: 'Verify Account or Personal Details',
    confidence: 'MEDIUM',
    explanation: 'The message asks you to verify personal, banking, or account information.',
    matcher: (text, context) =>
      matchFirstImperative(text, context, [
        /\bverify\s+(?:your\s+)?(?:account|details|identity|kyc|pan|information)\b/i,
      ]),
  },

  // 17. Informational Notification (Pure Confirmation, no imperative demand)
  {
    type: 'INFORMATIONAL_NOTIFICATION',
    label: 'Informational Notification',
    confidence: 'HIGH',
    explanation: 'The message provides a status update or confirmation without demanding any action.',
    matcher: (text, context) => {
      if (context.isEntirelyInformational) {
        const match = text.match(
          /\b(?:was\s+successful|has\s+been\s+credited|payment\s+received|thank\s+you\s+for\s+using)\b/i
        );
        return match ? match[0] : 'Informational receipt';
      }
      return null;
    },
  },
];

/**
 * Extracts all requested actions from the message taking linguistic context into account.
 */
export function extractRequestedActions(
  text: string,
  context: MessageContext
): DetectedAction[] {
  const detected: DetectedAction[] = [];
  const seenTypes = new Set<RequestedActionType>();

  for (const rule of ACTION_RULES) {
    if (seenTypes.has(rule.type)) continue;

    const matchedSnippet = rule.matcher(text, context);
    if (matchedSnippet) {
      seenTypes.add(rule.type);
      detected.push({
        type: rule.type,
        label: rule.label,
        matchedSnippet,
        confidence: rule.confidence,
        explanation: rule.explanation,
      });
    }
  }

  return detected;
}

export interface IntentComparisonResult {
  status: IntentMismatchStatus;
  title: string;
  explanation: string;
  whyItMatters: string;
}

/**
 * Evaluates the detected actions against the user's declared goal.
 */
export function compareIntentWithActions(
  intent: UserIntent,
  actions: DetectedAction[],
  context: MessageContext,
  hasPressureSignals = false
): IntentComparisonResult {
  const actionTypes = new Set(actions.map((a) => a.type));

  const hasCredentialDisclosure =
    actionTypes.has('SHARE_OTP') || actionTypes.has('REVEAL_PASSWORD');
  const hasRemoteControl = actionTypes.has('GRANT_REMOTE_ACCESS');
  const hasPaymentDemand =
    actionTypes.has('PAY_FEE') ||
    actionTypes.has('APPROVE_PAYMENT') ||
    actionTypes.has('ENTER_UPI_PIN') ||
    actionTypes.has('SCAN_QR') ||
    actionTypes.has('TRANSFER_MONEY');

  // Case 1: Unspecified Intent ("Not Sure / Other")
  if (intent === 'OTHER_NOT_SURE') {
    if (hasCredentialDisclosure || hasRemoteControl) {
      return {
        status: 'CRITICAL_RISK_ACTION',
        title: 'Critical Action Detected: Disclosing Secrets or Granting Remote Access',
        explanation:
          'Even without a specific goal selected, this message demands authentication secrets (OTP/password) or remote device access.',
        whyItMatters:
          'Legitimate organizations never ask for OTPs, passwords, or remote control access via messages.',
      };
    }

    return {
      status: 'UNSPECIFIED_INTENT',
      title: 'General Security Evaluation (Intent Not Specified)',
      explanation:
        'Because no specific intention was selected, TrustPause evaluated the message for independent scam patterns, coercion, and credential demands.',
      whyItMatters:
        'Always pause to clarify your own goal before responding to unsolicited messages.',
    };
  }

  // Case 2: User wants to RECEIVE MONEY
  if (intent === 'RECEIVE_MONEY') {
    if (hasPaymentDemand) {
      return {
        status: 'CONTRADICTION',
        title: 'Intent Contradiction: You Want to Receive Money, but Message Demands Payment',
        explanation:
          "You're trying to receive money, but this message asks you to approve a payment, pay a fee, scan a QR code, or enter a PIN. That action causes money to leave your account rather than arrive in it.",
        whyItMatters:
          'Under National Payments Corporation of India (NPCI) guidelines, receiving money or refunds into a bank or UPI account NEVER requires entering a UPI PIN, scanning a QR code, or paying an upfront release fee. Authentic refunds credit automatically.',
      };
    }

    if (hasCredentialDisclosure || hasRemoteControl) {
      return {
        status: 'CRITICAL_RISK_ACTION',
        title: 'Severe Contradiction: Receiving Money Never Requires OTPs or Remote Access',
        explanation:
          'You intended to receive money, but the message asks you to disclose an OTP/password or grant remote device access.',
        whyItMatters:
          'Disclosing authentication secrets or screen access enables attackers to steal funds instead of sending them.',
      };
    }

    if (context.isEntirelyInformational || actionTypes.has('INFORMATIONAL_NOTIFICATION')) {
      return {
        status: 'CONSISTENT_INFORMATIONAL',
        title: 'Action Aligns with Goal: Informational Credit Notice',
        explanation:
          'Your intention is to receive money, and this message appears to be an informational notification reporting that funds were credited. It does not ask you to transfer funds or share credentials.',
        whyItMatters:
          'While no payment demands were detected, always confirm that funds actually appear in your official banking or UPI app balance before delivering goods or providing services.',
      };
    }
  }

  // Case 3: User wants to SEND MONEY
  if (intent === 'SEND_MONEY') {
    if (hasCredentialDisclosure || hasRemoteControl) {
      return {
        status: 'CRITICAL_RISK_ACTION',
        title: 'Dangerous Request: Sending Money Never Requires Sharing OTPs or Remote Access',
        explanation:
          'You intended to send money, but the message asks you to share an OTP/password or install remote-access software.',
        whyItMatters:
          'You should only enter your PIN or OTP inside your own trusted payment app—never share them with another person or give remote device control.',
      };
    }

    if (hasPaymentDemand) {
      if (hasPressureSignals) {
        return {
          status: 'MATCH_WITH_PRESSURE',
          title: 'Action Matches Goal, but High Pressure or Impersonation Signals Detected',
          explanation:
            'The message asks you to transfer or pay money, which matches your declared goal. However, it uses urgent deadlines, authority claims, or tells you not to verify independently.',
          whyItMatters:
            'Fraudsters exploit intentional transfers using impersonated managers or urgent payment demands while blocking verification calls. Stop and verify via a trusted phone number before transferring.',
        };
      }

      return {
        status: 'MATCH_VERIFY_NEEDED',
        title: 'Action Matches Stated Goal, but Verification is Required',
        explanation:
          'The message asks you to send or transfer money, which matches your declared intention. However, matching your intention does NOT make the transaction safe.',
        whyItMatters:
          'Fraudsters exploit intentional transfers using fake invoices, impersonated managers, or altered account numbers. Always verify the recipient identity through an established phone number or trusted channel before hitting send.',
      };
    }
  }

  // Case 4: User wants to VERIFY INFORMATION
  if (intent === 'VERIFY_INFORMATION') {
    if (hasCredentialDisclosure || actionTypes.has('ENTER_UPI_PIN') || actionTypes.has('SCAN_QR')) {
      return {
        status: 'CRITICAL_RISK_ACTION',
        title: 'Severe Contradiction: Information Verification Never Requires Disclosing OTPs, Passwords, or PINs',
        explanation:
          'You intended to check or verify an account status, but the message instructs you to disclose an OTP/password or enter your UPI PIN.',
        whyItMatters:
          'One-Time Passwords and passwords authenticate transactions and logins. Disclosing them gives the caller or sender immediate authorization to empty your account or take over your services.',
      };
    }

    if (hasRemoteControl || actionTypes.has('INSTALL_APP')) {
      return {
        status: 'CRITICAL_RISK_ACTION',
        title: 'Severe Contradiction: Routine Verification Never Requires Installing Unverified Apps or Remote Access',
        explanation:
          'You intended to verify account information, but the message instructs you to install an application/APK or remote support software.',
        whyItMatters:
          'Sideloaded APKs and remote screen-sharing applications (AnyDesk, QuickSupport, TeamViewer) can inspect your screen, intercept incoming SMS OTPs, and hijack payment apps.',
      };
    }

    if (
      actionTypes.has('CLICK_LINK') ||
      actionTypes.has('VERIFY_ACCOUNT') ||
      actionTypes.has('ENTER_BANK_DETAILS') ||
      actionTypes.has('SHARE_PERSONAL_INFO')
    ) {
      return {
        status: 'CONTRADICTION',
        title: 'Suspicious Verification Channel: Avoid External Links or Unsolicited Data Forms',
        explanation:
          'You intended to verify account details, but the message directs you to an external website or asks you to submit personal or bank details.',
        whyItMatters:
          'Phishing websites closely replicate legitimate bank portals. Always navigate directly to your bank or service provider app or official website rather than tapping SMS links.',
      };
    }

    if (context.isEntirelyInformational || actionTypes.has('INFORMATIONAL_NOTIFICATION')) {
      return {
        status: 'CONSISTENT_INFORMATIONAL',
        title: 'Status Update Consistent with Verification',
        explanation:
          'The message provides a status update or confirmation without demanding that you click unverified links, disclose secrets, or make payments.',
        whyItMatters:
          'The message appears informational. Verify against your official banking statements if you did not initiate the transaction.',
      };
    }
  }

  // Case 5: User wants to SHARE ACCESS / SUPPORT
  if (intent === 'SHARE_ACCESS') {
    if (hasRemoteControl || hasCredentialDisclosure || actionTypes.has('APPROVE_LOGIN')) {
      return {
        status: 'CRITICAL_RISK_ACTION',
        title: 'High Risk Action: Sharing Device Control or Authentication Secrets',
        explanation:
          'You indicated an intent to provide access or assist support. The message asks for remote device control, login approval, or secret authentication codes.',
        whyItMatters:
          'Even when expecting tech support, authentic bank or payment staff are strictly prohibited from requesting remote phone control, passwords, or one-time passcodes from an unverified contact.',
      };
    }
  }

  // Default Fallback
  if (actions.length === 0 || context.hasSafetyAdvisory || context.isEntirelyInformational) {
    return {
      status: 'CONSISTENT_INFORMATIONAL',
      title: context.hasSafetyAdvisory
        ? 'Official Security Advisory Detected'
        : 'Informational Content (No Demands Detected)',
      explanation: context.hasSafetyAdvisory
        ? 'This message appears to be a security notice or warning. It advises caution rather than requesting that you perform sensitive actions.'
        : 'No urgent payment requests, credential demands, or suspicious actions were requested in this message.',
      whyItMatters:
        'Informational messages and advisories should still be independently cross-referenced with your official banking records.',
    };
  }

  return {
    status: 'MATCH_VERIFY_NEEDED',
    title: 'Review Requested Action Against Your Intended Goal',
    explanation:
      'Evaluate whether the action requested by this message genuinely aligns with what you intended to achieve.',
    whyItMatters:
      'Taking a pause before acting gives you time to verify through official, trusted channels.',
  };
}
