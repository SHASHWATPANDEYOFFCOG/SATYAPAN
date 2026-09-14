/**
 * Indian statutory identifier structure.
 *
 * The demo universe generates identifiers that are *structurally valid* —
 * a GSTIN whose mod-36 check digit actually computes, a PAN whose fourth
 * character is the right entity code. This matters beyond realism: the CAG
 * found 144 bidders whose GSTIN failed its own checksum and 94 whose embedded
 * PAN did not match the registered one. Those are exactly the defects the
 * offline validators below catch with no network call at all, so the demo has
 * to be able to produce both valid and deliberately invalid specimens.
 */

const CODES = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function codeOf(ch: string): number {
  const i = CODES.indexOf(ch);
  if (i < 0) throw new Error(`character outside GSTIN alphabet: ${ch}`);
  return i;
}

/** The mod-36 check character for the first 14 characters of a GSTIN. */
export function gstinCheckDigit(first14: string): string {
  if (first14.length !== 14) throw new Error('GSTIN body must be 14 characters');
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codeOf(first14[i]!) * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  const remainder = sum % 36;
  return CODES[(36 - remainder) % 36]!;
}

/** Build a complete, checksum-correct GSTIN from a state code and a PAN. */
export function buildGstin(stateCode: string, pan: string, entityNo = '1', z = 'Z'): string {
  const body = `${stateCode}${pan}${entityNo}${z}`;
  return body + gstinCheckDigit(body);
}

export interface ValidationResult {
  ok: boolean;
  /** Shown verbatim to the officer when it fails. */
  reason?: string;
}

const GSTIN_SHAPE = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/**
 * Offline GSTIN validation — no network, no API key, no rate limit.
 * This is the check that would have caught all 144 defective GSTINs.
 */
export function validateGstin(gstin: string): ValidationResult {
  if (gstin.length !== 15) return { ok: false, reason: 'GSTIN must be 15 characters' };
  if (!GSTIN_SHAPE.test(gstin)) return { ok: false, reason: 'GSTIN structure is malformed' };
  const expected = gstinCheckDigit(gstin.slice(0, 14));
  if (expected !== gstin[14]) {
    return { ok: false, reason: `GSTIN check digit fails: expected ${expected}` };
  }
  return { ok: true };
}

const PAN_SHAPE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/** Fourth character of a PAN encodes the holder type. */
export const PAN_ENTITY_CODE = {
  C: 'Company',
  P: 'Individual',
  H: 'Hindu Undivided Family',
  F: 'Firm / LLP',
  A: 'Association of Persons',
  T: 'Trust',
  B: 'Body of Individuals',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government',
} as const;

export type PanEntityCode = keyof typeof PAN_ENTITY_CODE;

export function validatePan(pan: string): ValidationResult {
  if (!PAN_SHAPE.test(pan)) return { ok: false, reason: 'PAN structure is malformed' };
  const entity = pan[3] as PanEntityCode;
  if (!(entity in PAN_ENTITY_CODE)) {
    return { ok: false, reason: `PAN fourth character "${entity}" is not a valid entity code` };
  }
  return { ok: true };
}

/** The PAN embedded inside a GSTIN must match the registered PAN. */
export function panInsideGstin(gstin: string): string {
  return gstin.slice(2, 12);
}

export function crossCheckPanGstin(pan: string, gstin: string): ValidationResult {
  const embedded = panInsideGstin(gstin);
  if (embedded !== pan) {
    return { ok: false, reason: `PAN inside GSTIN (${embedded}) does not match registered PAN` };
  }
  return { ok: true };
}

/** Display form for a PAN: never show the whole thing in a list view. */
export function maskPan(pan: string): string {
  return `${pan.slice(0, 5)}****${pan.slice(-1)}`;
}

/** Corporate Identity Number: L/U + 5 industry digits + state + year + type + 6. */
export function buildCin(
  listed: 'L' | 'U',
  industry: string,
  state: string,
  year: number,
  type: string,
  serial: string,
): string {
  return `${listed}${industry}${state}${year}${type}${serial}`;
}

const CIN_SHAPE = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

export function validateCin(cin: string): ValidationResult {
  return CIN_SHAPE.test(cin) ? { ok: true } : { ok: false, reason: 'CIN structure is malformed' };
}
