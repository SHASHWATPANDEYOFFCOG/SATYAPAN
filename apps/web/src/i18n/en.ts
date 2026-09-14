export const en = {
  app: {
    name: 'SATYAPAN',
    tagline: 'Verified Procurement Intelligence',
    skipToContent: 'Skip to main content',
  },
  nav: {
    overview: 'Overview',
    tenders: 'Tenders',
    alerts: 'Alerts',
    audit: 'Audit trail',
    sources: 'Sources',
    search: 'Search',
    commandHint: 'Search',
    theme: 'Toggle theme',
    language: 'Language',
    officer: 'Procurement Officer',
  },
  queue: {
    title: 'Needs your attention',
    subtitle: 'ranked by decision impact, not by score',
    furtherBidders: '{{count}} further bidders · no exceptions · coverage above 95% · recommended: proceed',
    open: 'Open',
    empty: 'No bidders match this filter.',
    clearFilter: 'Clear filter',
  },
  score: {
    compliance: 'Compliance',
    coverage: 'Coverage',
    risk: 'Integrity risk',
    band: 'Confidence band',
    coverageHelp:
      'Coverage is the weighted share of requirements we could actually determine. It is shown beside the score and never averaged into it.',
  },
  decision: {
    title: 'Decision panel',
    recommends: 'SATYAPAN recommends',
    yours: 'The decision is yours. Recording it writes your identity, the reason code and this evidence set to the audit ledger.',
    qualify: 'Qualify',
    seekClarification: 'Seek clarification',
    markNonResponsive: 'Mark non-responsive',
    escalate: 'Escalate',
    reasonRequired: 'A reason code is required for every option.',
    reasonCode: 'Reason code',
    justification: 'Justification',
    record: 'Record decision',
    recorded: 'Decision recorded to the ledger',
  },
  evidence: {
    title: 'Evidence',
    assertions: '{{sourced}} of {{total}} sourced',
    openDrawer: 'Open the evidence for this value',
    document: 'Document',
    forensics: 'Forensic finding',
    fusion: 'Fusion probability',
    crossDoc: 'Cross-document check',
    rawPayload: 'Raw source payload',
    storedNotice:
      'Stored in the Evidence Vault under object-lock. This view is itself recorded in the audit ledger.',
    exportPack: 'Export Audit Defence Pack (PDF)',
    noSignature: 'no',
    signaturePresent: 'Signature present',
    close: 'Close evidence',
  },
  sources: {
    title: 'Source health',
    ok: 'OK',
    degraded: 'Degraded',
    unreachable: 'Unreachable',
    pending: 'Pending',
    humanTask: 'Human task',
    breaker: 'Breaker',
    rung: 'Rung',
  },
  run: {
    coverage: 'Coverage',
    completedIn: 'Completed in {{time}}',
    running: 'Verifying…',
  },
  states: {
    loading: 'Loading',
    errorTitle: 'Something did not load',
    retry: 'Retry',
    emptyTitle: 'Nothing here yet',
  },
};

/**
 * The shape every locale must satisfy. Deliberately NOT `as const`: the
 * contract is "these keys exist and hold strings", not "these keys hold this
 * English text", which is what a literal type would assert.
 */
export type Dictionary = typeof en;
