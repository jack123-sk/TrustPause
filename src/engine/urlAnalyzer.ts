/**
 * URL and Domain Analysis
 * Local heuristic parsing of URLs embedded in messages.
 * Does NOT perform network calls or visit endpoints.
 */

import { ExtractedUrl } from '../types';

const URL_REGEX = /(?:https?:\/\/|www\.)[^\s<>"'{}|\\^`[\]]+/gi;

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'is.gd',
  'cutt.ly',
  'rb.gy',
  'ow.ly',
  'buff.ly',
  'tiny.cc',
  'rebrand.ly',
  'goo.gl',
  'shorturl.at',
  'tiny.one',
]);

const IP_HOST_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?$/;

const SUSPICIOUS_TLDS = new Set(['xyz', 'top', 'tk', 'ml', 'ga', 'cf', 'gq', 'click', 'buzz', 'work']);

// Sensitive brands and payment terms frequently abused in phishing domains
const SENSITIVE_KEYWORDS = [
  'sbi',
  'hdfc',
  'icici',
  'axis',
  'pnb',
  'paytm',
  'phonepe',
  'gpay',
  'upi',
  'kyc',
  'refund',
  'verify',
  'secure',
  'update',
  'login',
  'portal',
  'electricity',
  'bill',
  'aadhaar',
  'pan',
];

// Common digit/letter lookalike substitutions for major financial brands
const LOOKALIKE_PATTERNS: RegExp[] = [
  /\bsb[1l!]\b/i,
  /\bhdf[c0]\b/i,
  /\bpaypa[1l]\b/i,
  /\bpayt[mrn]\d+\b/i,
  /\b[1i]c[1i]c[1i]\b/i,
];

/**
 * Extracts and inspects URLs from raw message text locally.
 */
export function extractAndAnalyzeUrls(text: string): ExtractedUrl[] {
  if (!text) return [];

  const matches = text.match(URL_REGEX);
  if (!matches) return [];

  const results: ExtractedUrl[] = [];
  const seenUrls = new Set<string>();

  for (const rawMatch of matches) {
    // Strip trailing punctuation often caught in prose
    const cleanedUrl = rawMatch.replace(/[.,!?;:)\]]+$/, '');

    if (seenUrls.has(cleanedUrl)) continue;
    seenUrls.add(cleanedUrl);

    try {
      const normalized = cleanedUrl.startsWith('http') ? cleanedUrl : `http://${cleanedUrl}`;
      const parsed = new URL(normalized);

      const hostname = parsed.hostname.toLowerCase();
      const protocol = parsed.protocol.replace(':', '').toUpperCase();
      const isShortener = SHORTENER_DOMAINS.has(hostname);
      const isIpAddress = IP_HOST_REGEX.test(hostname);
      const isIdn = hostname.includes('xn--') || /[^\x00-\x7F]/.test(cleanedUrl);
      const hasUserInfoAt = Boolean(parsed.username || parsed.password || normalized.includes('@'));

      const isFictionalDemo =
        hostname.endsWith('.example') ||
        hostname.endsWith('.test') ||
        hostname.endsWith('.invalid') ||
        hostname.includes('example.com') ||
        hostname.includes('example.org');

      let isSuspiciousPattern = false;
      const notes: string[] = [];

      if (isIpAddress) {
        isSuspiciousPattern = true;
        notes.push('URL points directly to a raw IP address instead of a recognized domain name.');
      } else if (isShortener) {
        isSuspiciousPattern = true;
        notes.push('URL uses a link-shortening service, concealing the actual destination.');
      } else if (isFictionalDemo) {
        notes.push('This is an illustrative, fictional demo domain that cannot lead to a live site.');
      } else {
        if (hasUserInfoAt) {
          isSuspiciousPattern = true;
          notes.push('URL contains an "@" symbol in the address, a technique used to mask the real destination host.');
        }

        if (isIdn) {
          isSuspiciousPattern = true;
          notes.push('URL uses an Internationalized Domain Name (IDN / punycode), which can be used for lookalike character attacks.');
        }

        const matchedKeywords = SENSITIVE_KEYWORDS.filter((kw) => hostname.includes(kw));
        const hasMultipleKeywords = matchedKeywords.length >= 2;
        const hasHyphensWithKeyword = hostname.includes('-') && matchedKeywords.length >= 1;
        const labels = hostname.split('.');
        const tld = labels[labels.length - 1] || '';
        const hasSuspiciousTld = SUSPICIOUS_TLDS.has(tld) && matchedKeywords.length >= 1;
        const hasExcessiveSubdomains = labels.length >= 4 && matchedKeywords.length >= 1;
        const hasLookalike = LOOKALIKE_PATTERNS.some((p) => p.test(hostname));

        if (hasMultipleKeywords || hasHyphensWithKeyword || hasSuspiciousTld || hasExcessiveSubdomains) {
          isSuspiciousPattern = true;
          notes.push(
            `Domain contains banking/security keywords (${matchedKeywords.join(', ')}) with unusual structure or hyphenation.`
          );
        } else if (hasLookalike) {
          isSuspiciousPattern = true;
          notes.push('Hostname resembles a lookalike spelling of a financial brand.');
        }

        if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
          isSuspiciousPattern = true;
          notes.push(`Uses non-standard port :${parsed.port}.`);
        }
      }

      if (protocol === 'HTTP' && !isFictionalDemo) {
        notes.push('Uses unencrypted HTTP instead of HTTPS.');
      }

      results.push({
        raw: cleanedUrl,
        hostname,
        protocol,
        isShortener,
        isIpAddress,
        isIdn,
        isSuspiciousPattern,
        isFictionalDemo,
        note: notes.length > 0 ? notes.join(' ') : undefined,
      });
    } catch {
      results.push({
        raw: cleanedUrl,
        hostname: 'unknown',
        protocol: 'UNKNOWN',
        isShortener: false,
        isIpAddress: false,
        isIdn: false,
        isSuspiciousPattern: true,
        isFictionalDemo: false,
        note: 'Malformed URL structure detected.',
      });
    }
  }

  return results;
}
