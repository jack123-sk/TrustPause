/**
 * Plain-English Explanation and Safety Recommendations Builder
 * Transforms technical heuristic findings into actionable, non-jargon guidance.
 */

import {
  RiskLevel,
  IntentMismatchStatus,
  ScamIndicator,
  UserIntent,
  DetectedAction,
} from '../types';

export interface ExplanationGuidance {
  primarySummary: string;
  recommendedSteps: string[];
  disclaimer: string;
}

export function buildExplanationAndSteps(
  riskLevel: RiskLevel,
  _mismatchStatus: IntentMismatchStatus,
  indicators: ScamIndicator[],
  selectedIntent: UserIntent,
  isInformational: boolean,
  detectedActions: DetectedAction[] = []
): ExplanationGuidance {
  const steps: string[] = [];
  const actionTypes = new Set(detectedActions.map((a) => a.type));

  const hasOtpDemand =
    indicators.some((i) => i.category === 'OTP_OR_CREDENTIAL_THEFT') ||
    actionTypes.has('SHARE_OTP') ||
    actionTypes.has('REVEAL_PASSWORD');
  const hasRemoteAccess =
    indicators.some((i) => i.id === 'req-remote-access') ||
    actionTypes.has('GRANT_REMOTE_ACCESS');
  const hasApkInstall =
    indicators.some((i) => i.id === 'ind-apk-download') || actionTypes.has('INSTALL_APP');
  const hasUpiPinTrap =
    indicators.some((i) => i.category === 'UPI_PIN_OR_COLLECT_TRAP') ||
    actionTypes.has('SCAN_QR') ||
    (selectedIntent === 'RECEIVE_MONEY' && actionTypes.has('ENTER_UPI_PIN'));
  const hasSuspensionThreat = indicators.some((i) => i.category === 'ACCOUNT_SUSPENSION_OR_THREAT');
  const hasAdvanceFee =
    indicators.some((i) => i.category === 'ADVANCE_FEE_OR_FAKE_PRIZE') ||
    indicators.some((i) => i.category === 'FAKE_REFUND_CLAIM');
  const hasAvoidVerification = indicators.some((i) => i.category === 'AVOID_VERIFICATION');
  const hasChannelSwitch = indicators.some((i) => i.category === 'CHANNEL_SWITCH');
  const hasSensitiveInfo =
    indicators.some((i) => i.category === 'SENSITIVE_INFO_REQUEST') ||
    actionTypes.has('ENTER_BANK_DETAILS') ||
    actionTypes.has('SHARE_PERSONAL_INFO');
  const hasLinks =
    indicators.some((i) => i.category === 'SUSPICIOUS_LINK_OR_SHORTENER') ||
    actionTypes.has('CLICK_LINK');

  if (hasOtpDemand) {
    steps.push(
      'NEVER share your OTP, security PIN, password, or CVV with anyone, even someone claiming to be bank or support staff.'
    );
    steps.push(
      'If you already shared an OTP or password, immediately call your bank’s official 24x7 emergency helpline to freeze your account and change your credentials.'
    );
  }

  if (hasRemoteAccess) {
    steps.push(
      'Do NOT install any screen-sharing applications (AnyDesk, TeamViewer, QuickSupport) or share access codes with an unverified caller.'
    );
    steps.push(
      'If already installed, immediately disconnect your phone from Wi-Fi/mobile data and uninstall the application.'
    );
  }

  if (hasApkInstall) {
    steps.push(
      'Do NOT download or install APK files sent over WhatsApp, SMS, or unfamiliar links. Only install apps from official app stores.'
    );
  }

  if (hasUpiPinTrap) {
    steps.push(
      'Remember the NPCI rule: You NEVER need to enter your UPI PIN or scan a QR code to RECEIVE money.'
    );
    steps.push(
      'Decline any unexpected "Collect Requests" inside your Google Pay, PhonePe, or Paytm apps.'
    );
  }

  if (hasAdvanceFee) {
    steps.push(
      'Do not transfer processing fees or deposits to unlock refunds, prizes, or job offers. Real refunds credit automatically.'
    );
  }

  if (hasAvoidVerification) {
    steps.push(
      'Verify the request independently by calling the known, saved phone number of your manager, colleague, or bank—not a number in the message.'
    );
  }

  if (hasChannelSwitch) {
    steps.push(
      'Be cautious of requests to move conversations to personal WhatsApp or Telegram accounts; use official in-app support instead.'
    );
  }

  if (hasSensitiveInfo) {
    steps.push(
      'Do not submit Aadhaar, PAN, bank account numbers, or debit/credit card details through links or chat messages.'
    );
  }

  if (hasSuspensionThreat || hasLinks) {
    steps.push(
      'Do not tap links sent via SMS or WhatsApp claiming your bank account, SIM, or electricity will be blocked.'
    );
    steps.push(
      'Log into your official banking app or service portal independently by opening the app directly or typing its verified official address.'
    );
  }

  // General fallback steps depending on overall risk
  if (riskLevel === 'LOW' && isInformational) {
    steps.push(
      'Review this notification against your official bank passbook or statement to ensure you recognize the transaction.'
    );
    steps.push(
      'No action is needed if you recognize the transaction. Never reply to unsolicited confirmation messages requesting verification.'
    );
  } else if (steps.length === 0) {
    if (selectedIntent === 'SEND_MONEY') {
      steps.push(
        'Independently verify the recipient name, UPI ID, or account number through a trusted voice call before sending funds.'
      );
      steps.push(
        'Pause and confirm the exact amount and recipient inside your payment app before entering your UPI PIN.'
      );
    } else {
      steps.push('Pause and do not click any links, download attachments, or reply to the sender.');
      steps.push(
        'Contact the official customer service number printed on the back of your card, utility bill, or official app.'
      );
      steps.push(
        'In India, report suspected cyber fraud immediately at cybercrime.gov.in or by dialing 1930.'
      );
    }
  }

  let primarySummary: string;
  if (riskLevel === 'CRITICAL') {
    primarySummary =
      'CRITICAL WARNING: This message demands actions that pose an immediate danger to your account security (such as revealing secret authentication codes or granting device control). Exercise extreme caution and do not comply.';
  } else if (riskLevel === 'HIGH') {
    primarySummary =
      'HIGH RISK: The message exhibits strong indicators of a payment scam or coercive pressure designed to divert your money or credentials.';
  } else if (riskLevel === 'CAUTION') {
    primarySummary =
      'CAUTION: While no critical authentication threats were detected, the message requires careful independent verification before taking action.';
  } else {
    primarySummary =
      'LOW RISK INDICATORS: No major scam patterns or intent contradictions were detected in this message. However, TrustPause cannot independently verify the authenticity of the sender.';
  }

  const disclaimer =
    'Disclaimer: TrustPause provides heuristic, privacy-preserving analysis to assist your decision-making. It cannot verify sender identity, cannot guarantee that any message is safe, and does not replace independent checks.';

  return {
    primarySummary,
    recommendedSteps: steps,
    disclaimer,
  };
}
