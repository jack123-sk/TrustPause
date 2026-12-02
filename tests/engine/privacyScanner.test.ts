import { describe, it, expect } from 'vitest';
import { scanPrivacy, redactSecrets } from '../../src/engine/privacyScanner';

describe('Privacy Scanner and Redaction', () => {
  it('detects and redacts potential 6-digit OTP codes', () => {
    const text = 'Your verification code OTP: 489123. Do not share.';
    const detection = scanPrivacy(text);
    expect(detection.containsPotentialOtp).toBe(true);

    const redacted = redactSecrets(text);
    expect(redacted).not.toContain('489123');
    expect(redacted).toContain('[PROTECTED-CODE-REDACTED]');
  });

  it('detects and redacts potential 16-digit credit card numbers', () => {
    const text = 'Card number: 4111 2222 3333 4444 expired.';
    const detection = scanPrivacy(text);
    expect(detection.containsPotentialCard).toBe(true);

    const redacted = redactSecrets(text);
    expect(redacted).not.toContain('4111 2222 3333 4444');
    expect(redacted).toContain('[CARD: ****-****-****-4444]');
  });

  it('redacts OTPs phrased with "is" and explicit passwords, without false-flagging years', () => {
    const benignYear = 'Your annual statement for 2026 is ready.';
    expect(scanPrivacy(benignYear).containsPotentialOtp).toBe(false);

    const otpSentence = 'Your OTP is 774190 and password: Secret99.';
    const detection = scanPrivacy(otpSentence);
    expect(detection.containsPotentialOtp).toBe(true);
    expect(detection.containsPotentialPassword).toBe(true);

    const redacted = redactSecrets(otpSentence);
    expect(redacted).not.toContain('774190');
    expect(redacted).not.toContain('Secret99');
    expect(redacted).toContain('[PROTECTED-CODE-REDACTED]');
    expect(redacted).toContain('[PASSWORD-REDACTED]');
  });
});
