/**
 * Context and Linguistic Analysis
 * Distinguishes between:
 * 1. Imperative requests directed at the user ("Pay ₹199", "Share the OTP")
 * 2. Security advisories and negated warnings ("Never share your OTP", "Bank will never ask for your PIN")
 * 3. User-reported past narratives ("The scammer told me to approve a payment, but I did not do it")
 * 4. Hypothetical / educational examples ("If someone asks you to share an OTP, ignore it")
 * 5. Informational confirmations ("Your payment of ₹850 was successful")
 */

export interface ParsedSentence {
  raw: string;
  isNegated: boolean;
  isSecurityAdvisory: boolean;
  isReportedNarrative: boolean;
  isHypotheticalOrWarning: boolean;
  isInformationalReceipt: boolean;
  matchedAdvisoryPattern?: string;
}

export interface MessageContext {
  sentences: ParsedSentence[];
  hasSafetyAdvisory: boolean;
  advisoryPhrases: string[];
  isEntirelyInformational: boolean;
  isUserNarrative: boolean;
}

// Patterns that signal a security warning or negative instruction
const ADVISORY_PATTERNS: RegExp[] = [
  /\bnever\s+share\b/i,
  /\bnever\s+disclose\b/i,
  /\bnever\s+give\b/i,
  /\bnever\s+tell\b/i,
  /\bnever\s+send\b/i,
  /\bnever\s+enter\b/i,
  /\bnever\s+reveal\b/i,
  /\bdo\s+not\s+share\b/i,
  /\bdon'?t\s+share\b/i,
  /\bdo\s+not\s+disclose\b/i,
  /\bdon'?t\s+disclose\b/i,
  /\bdo\s+not\s+give\b/i,
  /\bdon'?t\s+give\b/i,
  /\bdo\s+not\s+reveal\b/i,
  /\bdon'?t\s+reveal\b/i,
  /\bwill\s+never\s+ask\b/i,
  /\bdoes\s+not\s+ask\b/i,
  /\bnever\s+asks?\s+for\b/i,
  /\bdo\s+not\s+transfer\b/i,
  /\bnever\s+enter\s+upi\s+pin\s+to\s+receive\b/i,
  /\bsafety\s+tip\b/i,
  /\bsecurity\s+(?:notice|tip|alert|advisory)\b/i,
  /\bbe\s+aware\s+of\s+fraud\b/i,
  /\bcaution:\s*never\b/i,
  /\bignore\s+(?:messages?|calls?|anyone)\s+(?:that|who)\s+ask\b/i,
];

// Patterns signaling past narrative or quoted scammer dialogue
const REPORTED_NARRATIVE_PATTERNS: RegExp[] = [
  /\b(scammer|fraudster|caller|stranger|someone|person)\s+(told|asked|instructed|demanded|wanted)\s+me\b/i,
  /\bi\s+was\s+(?:told|asked)\s+to\b/i,
  /\bthey\s+(?:told|asked)\s+me\s+to\b/i,
  /\bhe\s+(?:told|asked)\s+me\s+to\b/i,
  /\bshe\s+(?:told|asked)\s+me\s+to\b/i,
  /\bbut\s+i\s+did\s+not\b/i,
  /\bbut\s+i\s+refused\b/i,
  /\bso\s+i\s+refused\b/i,
  /\bi\s+did\s+not\s+(do|send|share|approve|pay|click|install)\b/i,
];

// Hypothetical / conditional educational warnings
const HYPOTHETICAL_WARNING_PATTERNS: RegExp[] = [
  /\bif\s+(?:someone|anyone|a\s+caller|they|the\s+sender)\s+(?:asks|tells|instructs|demands|wants)\s+(?:you\s+)?to\b/i,
  /\bshould\s+(?:someone|anyone)\s+ask\s+(?:you\s+)?to\b/i,
  /\beven\s+if\s+(?:someone|anyone)\s+(?:asks|tells|claims|says)\b/i,
  /\b(?:beware|watch\s+out)\s+(?:of|for)\s+(?:messages?|scams?|calls?)\s+(?:asking|telling)\b/i,
  /\bsuppose\s+(?:someone|a\s+message)\s+(?:asks|tells)\s+you\b/i,
  /\bfor\s+example,?\s+(?:if|when)\s+someone\b/i,
];

// Informational receipt or status updates without actionable demands
const INFORMATIONAL_RECEIPT_PATTERNS: RegExp[] = [
  /\bwas\s+successful\b/i,
  /\bhas\s+been\s+credited\b/i,
  /\bpayment\s+received\b/i,
  /\bthank\s+you\s+for\s+using\b/i,
  /\btransaction\s+successful\b/i,
  /\bhas\s+been\s+debited\b/i,
  /\bbalance\s+is\b/i,
  /\bbill\s+paid\s+successfully\b/i,
  /\brecharge\s+successful\b/i,
];

// Imperative request markers (calls to action)
const IMPERATIVE_ACTION_MARKERS: RegExp[] = [
  /\b(pay|transfer|send|approve|share|reveal|click|install|download|call|contact|verify|scan|enter|submit|provide)\b/i,
];

/**
 * Splits text into individual sentences while preserving numbers, URLs, and file extensions.
 */
export function splitIntoSentences(text: string): string[] {
  if (!text || text.trim().length === 0) return [];

  const sanitized = text
    // Preserve common abbreviations
    .replace(/\b(e\.g\.|i\.e\.|mr\.|mrs\.|dr\.|vs\.|rs\.)/gi, (m) => m.replace(/\./g, '___DOT___'))
    // Preserve URLs and domain names (e.g. bit.ly, example.test)
    .replace(/(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9-]+\.[a-z]{2,}(?:\.[a-z]{2,})?)/gi, (m) =>
      m.replace(/\./g, '___DOT___')
    )
    // Preserve file extensions like .apk, .pdf, .exe
    .replace(/\.([a-z0-9]{2,4})\b/gi, '___DOT___$1')
    // Prevent splitting on decimal numbers like ₹2,000.50
    .replace(/(\d+)\.(\d+)/g, '$1___DOT___$2');

  const rawSentences = sanitized.split(/[.!?\n\r]+/).map((s) =>
    s.replace(/___DOT___/g, '.').trim()
  );

  return rawSentences.filter((s) => s.length > 0);
}

/**
 * Parses a single sentence for negation, advisories, hypotheticals, and narrative voice.
 */
export function parseSentence(sentence: string): ParsedSentence {
  let isSecurityAdvisory = false;
  let matchedAdvisoryPattern: string | undefined;

  for (const pattern of ADVISORY_PATTERNS) {
    const match = sentence.match(pattern);
    if (match) {
      isSecurityAdvisory = true;
      matchedAdvisoryPattern = match[0];
      break;
    }
  }

  const isReportedNarrative = REPORTED_NARRATIVE_PATTERNS.some((p) => p.test(sentence));
  const isHypotheticalOrWarning = HYPOTHETICAL_WARNING_PATTERNS.some((p) => p.test(sentence));
  const isInformationalReceipt = INFORMATIONAL_RECEIPT_PATTERNS.some((p) => p.test(sentence));

  const generalNegation = /\b(never|do not|don'?t|should not|shouldn'?t|must not|mustn'?t|not)\b/i.test(
    sentence
  );

  return {
    raw: sentence,
    isNegated: generalNegation || isSecurityAdvisory,
    isSecurityAdvisory,
    isReportedNarrative,
    isHypotheticalOrWarning,
    isInformationalReceipt,
    matchedAdvisoryPattern,
  };
}

/**
 * Extracts overall context and filters sentences where actions are legitimately requested
 * rather than warned against or narrated.
 */
export function analyzeMessageContext(text: string): MessageContext {
  const sentences = splitIntoSentences(text).map(parseSentence);

  const advisoryPhrases: string[] = [];
  let hasSafetyAdvisory = false;
  let hasReportedNarrative = false;
  let allInformational = sentences.length > 0;

  for (const s of sentences) {
    if (s.isSecurityAdvisory && s.matchedAdvisoryPattern) {
      hasSafetyAdvisory = true;
      advisoryPhrases.push(s.matchedAdvisoryPattern);
    }
    if (s.isReportedNarrative) {
      hasReportedNarrative = true;
    }
    // If a sentence contains an imperative action marker and is not an informational receipt,
    // advisory, narrative, or hypothetical warning, then the message is not purely informational.
    if (
      !s.isInformationalReceipt &&
      !s.isSecurityAdvisory &&
      !s.isReportedNarrative &&
      !s.isHypotheticalOrWarning &&
      IMPERATIVE_ACTION_MARKERS.some((p) => p.test(s.raw))
    ) {
      allInformational = false;
    }
  }

  return {
    sentences,
    hasSafetyAdvisory,
    advisoryPhrases,
    isEntirelyInformational: allInformational && sentences.length > 0,
    isUserNarrative: hasReportedNarrative,
  };
}

/**
 * Determines whether a specific phrase in the message is part of an active imperative instruction
 * rather than a negated advisory, reported past narrative, or hypothetical warning.
 */
export function isClauseImperative(clause: string, context: MessageContext): boolean {
  for (const pattern of ADVISORY_PATTERNS) {
    if (pattern.test(clause)) return false;
  }

  const normalizedClause = clause.toLowerCase().trim();

  for (const sentence of context.sentences) {
    if (sentence.raw.toLowerCase().includes(normalizedClause)) {
      if (
        sentence.isSecurityAdvisory ||
        sentence.isReportedNarrative ||
        sentence.isHypotheticalOrWarning
      ) {
        return false;
      }
    }
  }

  return true;
}
