import { createHash } from 'crypto';

/**
 * Generates an immutable SHA-256 hash of an agreement's core scope & commercial terms
 * at the moment of signing.
 */
export function hashAgreementSnapshot(payload: {
  agreementId: string;
  title: string;
  scopeMarkdown: string;
  termsMarkdown: string;
  totalValue: number;
  currency: string;
  signedByName: string;
  signedByEmail: string;
}): string {
  const canonical = JSON.stringify({
    agreementId: payload.agreementId,
    title: payload.title.trim(),
    scopeMarkdown: payload.scopeMarkdown.trim(),
    termsMarkdown: payload.termsMarkdown.trim(),
    totalValue: Number(payload.totalValue).toFixed(2),
    currency: payload.currency.toUpperCase(),
    signedByName: payload.signedByName.trim(),
    signedByEmail: payload.signedByEmail.trim().toLowerCase(),
  });

  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

/**
 * Generates an immutable SHA-256 fingerprint of a Change Request's commercial
 * impact and client sign-off at the moment of approval.
 */
export function hashChangeRequestSnapshot(payload: {
  changeRequestId: string;
  changeNumber: string;
  title: string;
  description: string;
  impactAmount: number;
  impactDays: number;
  currency: string;
  signedByName: string;
  signedByEmail: string;
}): string {
  const canonical = JSON.stringify({
    changeRequestId: payload.changeRequestId,
    changeNumber: payload.changeNumber.trim(),
    title: payload.title.trim(),
    description: payload.description.trim(),
    impactAmount: Number(payload.impactAmount).toFixed(2),
    impactDays: Math.trunc(Number(payload.impactDays) || 0),
    currency: payload.currency.toUpperCase(),
    signedByName: payload.signedByName.trim(),
    signedByEmail: payload.signedByEmail.trim().toLowerCase(),
  });

  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

