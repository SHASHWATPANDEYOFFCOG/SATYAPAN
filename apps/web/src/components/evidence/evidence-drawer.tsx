'use client';

import { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useQuery } from '@tanstack/react-query';
import { Download, Lock, X } from 'lucide-react';
import type { Assertion, Dossier } from '@/types/domain';
import { repository } from '@/data';
import { cn } from '@/lib/cn';
import { istTimestamp } from '@/lib/format';
import { useT } from '@/i18n';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { AssertionRow } from '@/components/domain/assertion-row';
import { TierBadge } from '@/components/domain/badges';
import { useEvidence } from './evidence-context';
import { DocumentCanvas } from './document-canvas';
import { CrossDocumentCheck, ForensicPanel } from './forensic-panel';

/**
 * The Evidence Drill-down — the signature interaction of the product.
 *
 * It opens over whatever the officer was doing, preserving that page's state
 * behind it, and it answers one question completely: where did this number
 * come from, how strongly was it established, and what is the system uneasy
 * about. Left is the compliance narrative, centre is the document with the
 * value boxed at its true coordinates, right is the forensic case.
 */
export function EvidenceDrawer(): JSX.Element {
  const { target, close } = useEvidence();
  const t = useT();

  const query = useQuery({
    queryKey: ['dossier', target?.tenderId, target?.bidderId],
    queryFn: () => repository.getDossier(target!.tenderId, target!.bidderId),
    enabled: Boolean(target),
  });

  // Opening a dossier is itself a ledger event. The officer is told so in the
  // footer; recording it is not optional and not deferred.
  useEffect(() => {
    if (target) void repository.recordView(target.bidderId, 'DOSSIER_VIEWED');
  }, [target]);

  return (
    <Dialog.Root open={Boolean(target)} onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45 data-[state=open]:animate-fade-up" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-bg shadow-overlay outline-none',
            'lg:w-[min(1280px,94vw)]',
            'data-[state=open]:animate-fade-up',
          )}
        >
          {query.isPending ? (
            <DrawerSkeleton onClose={close} />
          ) : query.isError ? (
            <div className="p-6">
              <Dialog.Title className="mb-3 text-h2">{t('evidence.title')}</Dialog.Title>
              <ErrorState error={query.error} onRetry={() => void query.refetch()} />
            </div>
          ) : (
            <DrawerBody dossier={query.data} focusAssertionId={target?.assertionId} />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function DrawerSkeleton({ onClose }: { onClose: () => void }): JSX.Element {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <Dialog.Title className="text-h3">Evidence</Dialog.Title>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close evidence">
          <X aria-hidden className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid flex-1 gap-4 overflow-hidden p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.85fr)]">
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-full w-full" />
        <div className="space-y-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}

function DrawerBody({
  dossier,
  focusAssertionId,
}: {
  dossier: Dossier;
  focusAssertionId?: string;
}): JSX.Element {
  const t = useT();

  // The assertion the drawer is focused on drives all three columns at once.
  const initial = useMemo(() => {
    if (focusAssertionId) {
      const match = dossier.assertions.find((a) => a.assertion_id === focusAssertionId);
      if (match) return match;
    }
    // Default to the most consequential line: whatever the ranked exceptions
    // put first, otherwise the first non-satisfied assertion, otherwise the top.
    const topException = [...dossier.exceptions].sort((a, b) => a.rank - b.rank)[0];
    if (topException) {
      const match = dossier.assertions.find((a) => a.assertion_id === topException.assertion_id);
      if (match) return match;
    }
    return dossier.assertions.find((a) => a.outcome !== 'SATISFIED') ?? dossier.assertions[0]!;
  }, [dossier, focusAssertionId]);

  const [selected, setSelected] = useState<Assertion>(initial);
  useEffect(() => setSelected(initial), [initial]);

  const sourced = dossier.assertions.filter((a) => a.fact_ids.length > 0).length;

  // Which document does the selected assertion point at?
  const selectedField = useMemo(() => {
    for (const factId of selected.fact_ids) {
      const fieldId = dossier.facts[factId]?.field_id;
      if (fieldId) return fieldId;
    }
    return null;
  }, [selected, dossier.facts]);

  const fieldsQuery = useQuery({
    queryKey: ['fields', dossier.documents[0]?.doc_id, selectedField],
    queryFn: async () => {
      const results = await Promise.all(
        dossier.documents.map((d) => repository.getDocumentFields(d.doc_id)),
      );
      return results.flat();
    },
    enabled: dossier.documents.length > 0,
  });

  const activeDoc = useMemo(() => {
    const all = fieldsQuery.data ?? [];
    const match = all.find((f) => f.field_id === selectedField);
    if (match) return dossier.documents.find((d) => d.doc_id === match.doc_id) ?? dossier.documents[0];
    return dossier.documents[0];
  }, [fieldsQuery.data, selectedField, dossier.documents]);

  const forensicsQuery = useQuery({
    queryKey: ['forensics', activeDoc?.doc_id],
    queryFn: () => repository.getDocumentForensics(activeDoc!.doc_id),
    enabled: Boolean(activeDoc),
  });

  const activePage = useMemo(() => {
    const all = fieldsQuery.data ?? [];
    return all.find((f) => f.field_id === selectedField)?.page ?? 1;
  }, [fieldsQuery.data, selectedField]);

  const headFact = dossier.facts[selected.fact_ids[0]];

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <Dialog.Title className="text-h3 text-text-primary">
            {dossier.bidder.legal_name}
          </Dialog.Title>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-caption text-text-muted">
            <span>{dossier.bidder.enterprise_class.toLowerCase()} enterprise</span>
            <span aria-hidden>·</span>
            {dossier.bidder.udyam ? (
              <>
                <span>Udyam {dossier.bidder.udyam}</span>
                <span aria-hidden>·</span>
              </>
            ) : null}
            <span>PAN {dossier.bidder.pan_masked}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-caption text-text-muted sm:inline">
            Evaluated as of {istTimestamp(dossier.as_of)}
          </span>
          <Dialog.Close asChild>
            <Button variant="ghost" size="icon" aria-label={t('evidence.close')}>
              <X aria-hidden className="h-4 w-4" />
            </Button>
          </Dialog.Close>
        </div>
      </div>

      {/* Three columns. On narrow screens they stack and the drawer becomes a
          full-screen sheet — the officer's phone is a real context, not a
          crushed desktop. */}
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,0.8fr)] lg:overflow-hidden">
        {/* LEFT — the compliance narrative */}
        <section
          aria-label="Assertions"
          className="flex min-h-0 flex-col gap-2 lg:overflow-y-auto lg:pr-1"
        >
          <p className="sticky top-0 z-10 bg-bg pb-1 text-caption uppercase tracking-wider text-text-faint">
            Assertions · {t('evidence.assertions', { sourced, total: dossier.assertions.length })}
          </p>
          {dossier.assertions.map((assertion) => (
            <AssertionRow
              key={assertion.assertion_id}
              assertion={assertion}
              facts={dossier.facts}
              selected={assertion.assertion_id === selected.assertion_id}
              onSelect={setSelected}
            />
          ))}
        </section>

        {/* CENTRE — the document, with the value boxed where it actually sits */}
        <section aria-label="Document" className="min-h-0 lg:overflow-y-auto">
          {activeDoc ? (
            <DocumentCanvas
              document={activeDoc}
              page={activePage}
              fields={(fieldsQuery.data ?? []).filter((f) => f.doc_id === activeDoc.doc_id)}
              forensics={forensicsQuery.data ?? null}
              highlightFieldId={selectedField}
            />
          ) : (
            <div className="flex h-full items-center justify-center rounded-sm border border-dashed border-line-strong px-6 py-12 text-center">
              <p className="max-w-xs text-small text-text-muted">
                This claim was established from an authoritative source rather than an uploaded
                document, so there is no page to show. The raw payload is below.
              </p>
            </div>
          )}
        </section>

        {/* RIGHT — why the system is uneasy */}
        <section aria-label="Forensic finding" className="min-h-0 space-y-3 lg:overflow-y-auto">
          {forensicsQuery.data ? (
            <ForensicPanel report={forensicsQuery.data} />
          ) : (
            <p className="rounded-sm border border-line bg-surface-2 px-3 py-2 text-small text-text-muted">
              No forensic anomaly on the documents supporting this claim.
            </p>
          )}

          {dossier.cross_doc_checks.map((check) => (
            <CrossDocumentCheck key={check.field} check={check} />
          ))}

          <div className="space-y-1 rounded-sm border border-line bg-surface-2 px-3 py-2">
            <p className="text-caption uppercase tracking-wider text-text-faint">
              Officer&apos;s brief
            </p>
            {dossier.brief.map((line, i) => (
              <p key={i} className="text-small text-text-secondary">
                {line}
              </p>
            ))}
          </div>
        </section>
      </div>

      {/* Footer — the raw payload, and the notice that this view is recorded */}
      <div className="border-t border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-caption text-text-muted">
              <span className="uppercase tracking-wider text-text-faint">
                {t('evidence.rawPayload')}
              </span>
              {headFact ? (
                <>
                  <span className="break-all text-text-secondary">
                    SHA-256 {headFact.evidence.evidence_sha256}
                  </span>
                  <span aria-hidden>·</span>
                  <span>retrieved {istTimestamp(headFact.evidence.retrieved_at)}</span>
                  <span aria-hidden>·</span>
                  <span>adapter {headFact.evidence.adapter}</span>
                  <span aria-hidden>·</span>
                  <span>rung {headFact.evidence.rung}</span>
                  <TierBadge tier={headFact.evidence.tier} />
                </>
              ) : null}
            </p>
            <p className="flex items-center gap-1.5 text-caption text-text-faint">
              <Lock aria-hidden className="h-3 w-3" />
              {t('evidence.storedNotice')}
            </p>
          </div>

          <Button variant="primary" size="sm" className="no-print">
            <Download aria-hidden className="h-3.5 w-3.5" />
            {t('evidence.exportPack')}
          </Button>
        </div>
      </div>
    </div>
  );
}
