'use client';

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import type { BBox, ExtractedField, ForensicReport, SatyapanDocument } from '@/types/domain';
import { cn } from '@/lib/cn';

/**
 * The centre column of the drill-down: the document, with the extracted value
 * boxed at its true coordinates.
 *
 * In live mode this renders the real PDF through pdf.js (see `PdfPage`, lazily
 * imported so the library never lands in the entry bundle). In demo mode there
 * is no real file to render, so we draw an honest facsimile at the same page
 * geometry and overlay the *same* normalised bounding boxes. The overlay is the
 * part that matters and it is identical in both modes: `bbox` is mandatory on
 * every extracted field precisely so this view can exist.
 */

const PAGE_RATIO = 1.414; // A4 portrait

// Several hundred kilobytes; only this view needs it, and only in live mode.
const PdfPage = lazy(() =>
  import('./pdf-page').then((m) => ({ default: m.PdfPage })),
);

export function DocumentCanvas({
  document: doc,
  page,
  fields,
  forensics,
  highlightFieldId,
  className,
}: {
  document: SatyapanDocument;
  page: number;
  fields: ExtractedField[];
  forensics: ForensicReport | null;
  highlightFieldId?: string | null;
  className?: string;
}): JSX.Element {
  const pageFields = useMemo(() => fields.filter((f) => f.page === page), [fields, page]);

  // A real file renders through pdf.js; if it cannot be read — or if there is
  // no file at all, as in demo mode — the facsimile carries the overlay
  // instead. The officer never loses the extracted value to a render failure.
  const [pdfFailed, setPdfFailed] = useState(false);
  const onPdfError = useCallback(() => setPdfFailed(true), []);
  const showPdf = Boolean(doc.file_uri) && !pdfFailed;

  return (
    <figure className={cn('flex flex-col gap-2', className)}>
      <div
        className="relative w-full overflow-hidden rounded-sm border border-line-strong bg-white shadow-card"
        style={{ aspectRatio: `1 / ${PAGE_RATIO}` }}
      >
        {showPdf ? (
          <Suspense fallback={null}>
            <PdfPage fileUri={doc.file_uri!} page={page} onError={onPdfError} />
          </Suspense>
        ) : (
          <Facsimile document={doc} page={page} />
        )}

        {/* The forensic heat region sits beneath the field boxes so the value
            stays readable — you want to SEE the altered number, not lose it. */}
        {forensics?.heat_region ? <HeatRegion bbox={forensics.heat_region} /> : null}

        {pageFields.map((field) => (
          <FieldBox
            key={field.field_id}
            field={field}
            active={highlightFieldId ? field.field_id === highlightFieldId : false}
          />
        ))}
      </div>

      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-caption text-text-muted">
        <span>
          {doc.label} · page {page} of {doc.pages}
        </span>
        <span className="font-mono text-text-faint">
          {doc.born_digital ? 'born-digital' : 'scanned'} · {pageFields.length} extracted field
          {pageFields.length === 1 ? '' : 's'}
          {showPdf ? null : ' · layout view'}
        </span>
      </figcaption>
    </figure>
  );
}

function pct(bbox: BBox): { left: string; top: string; width: string; height: string } {
  const [x0, y0, x1, y1] = bbox;
  return {
    left: `${x0 * 100}%`,
    top: `${y0 * 100}%`,
    width: `${(x1 - x0) * 100}%`,
    height: `${(y1 - y0) * 100}%`,
  };
}

function FieldBox({ field, active }: { field: ExtractedField; active: boolean }): JSX.Element {
  return (
    <div
      className={cn(
        'pointer-events-none absolute flex items-center rounded-[3px] border-2 px-1.5 transition-all duration-normal ease-enter',
        active
          ? 'border-danger bg-white shadow-[0_0_0_3px_var(--danger-soft)]'
          : 'border-accent/45 bg-white/80',
      )}
      style={pct(field.bbox)}
    >
      {/* The value as it appears on the page. This is the whole point of the
          centre column: the officer reads the figure in situ, not a
          transcription of it in a side panel. */}
      <span
        className={cn(
          'truncate font-mono text-[clamp(9px,1.9vw,15px)] font-semibold tracking-tight',
          active ? 'text-danger' : 'text-[#1a1a1a]',
        )}
      >
        {field.raw}
      </span>

      <span
        aria-hidden
        className={cn(
          'absolute -top-[17px] left-0 whitespace-nowrap rounded-t-[3px] px-1 font-mono text-[10px] leading-[16px]',
          active ? 'bg-danger text-white' : 'bg-accent text-accent-fg',
        )}
      >
        {field.field} · {field.confidence.toFixed(2)}
      </span>
    </div>
  );
}

function HeatRegion({ bbox }: { bbox: BBox }): JSX.Element {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute animate-pulse-soft rounded-sm"
      style={{
        ...pct(bbox),
        background:
          'radial-gradient(ellipse at center, rgba(239,68,68,0.38) 0%, rgba(239,68,68,0.16) 55%, rgba(239,68,68,0) 100%)',
      }}
    />
  );
}

/**
 * A deliberately plain rendering of the page's structure.
 *
 * It is not a forgery of a government certificate and does not pretend to be
 * one: it shows the layout — issuer block, title, the boxed value, seal and
 * signature area — so the overlay has something truthful to sit on. The real
 * document replaces it the moment a `file_uri` exists.
 */
function Facsimile({ document: doc, page }: { document: SatyapanDocument; page: number }): JSX.Element {
  const lines = useMemo(() => {
    // Stable pseudo-layout: same document, same page, same lines every time.
    const seedBase = doc.doc_id.length * 31 + page * 7;
    return Array.from({ length: 16 }, (_, i) => 42 + ((seedBase + i * 17) % 48));
  }, [doc.doc_id, page]);

  return (
    <div className="absolute inset-0 select-none px-[8%] py-[6%] text-[#1a1a1a]">
      <div className="flex items-start justify-between border-b border-[#d4d4d4] pb-[2%]">
        <div className="space-y-1">
          <div className="h-[6px] w-20 rounded-sm bg-[#c8c8c8]" />
          <div className="h-[4px] w-28 rounded-sm bg-[#e0e0e0]" />
        </div>
        <div className="h-9 w-9 rounded-full border-2 border-dashed border-[#c8c8c8]" />
      </div>

      <p className="mt-[6%] text-center text-[9px] font-semibold uppercase tracking-[0.2em] text-[#444]">
        {doc.label}
      </p>

      <div className="mt-[8%] space-y-[3.2%]">
        {lines.map((width, i) => (
          <div
            key={i}
            className="h-[4px] rounded-sm bg-[#e6e6e6]"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>

      <div className="absolute bottom-[8%] left-[8%] right-[8%] flex items-end justify-between">
        <div className="h-10 w-10 rounded-full border border-dashed border-[#c8c8c8]" />
        <div className="space-y-1 text-right">
          <div className="ml-auto h-[4px] w-24 rounded-sm bg-[#e0e0e0]" />
          <div className="ml-auto h-[4px] w-16 rounded-sm bg-[#ededed]" />
        </div>
      </div>
    </div>
  );
}
