'use client';

import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui/states';

/**
 * The live-mode document renderer.
 *
 * pdf.js beats an embedded browser viewer for exactly one reason, and it is the
 * reason this component exists: we need precise page coordinates. The bounding
 * box overlay sits on top of this canvas in normalised 0–1 space, so the box
 * drawn around a turnover figure lands on the figure itself at any zoom.
 *
 * The library is imported dynamically and lives in its own build chunk — it is
 * several hundred kilobytes and only this one view needs it.
 */
export function PdfPage({
  fileUri,
  page,
  onError,
}: {
  fileUri: string;
  page: number;
  /** Falls back to the facsimile rather than showing the officer a dead end. */
  onError: () => void;
}): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        // The worker ships with the library; resolving it through Vite keeps
        // it same-origin, which matters for a sovereign-cloud deployment that
        // allows no external fetches.
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString();

        const task = pdfjs.getDocument({ url: fileUri, withCredentials: true });
        cleanup = () => void task.destroy();

        const doc = await task.promise;
        if (disposed) return;

        const pdfPage = await doc.getPage(Math.min(Math.max(page, 1), doc.numPages));
        if (disposed) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        // Render at device resolution so the boxed value stays crisp.
        const scale = Math.min(2, window.devicePixelRatio || 1) * 1.5;
        const viewport = pdfPage.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await pdfPage.render({ canvasContext: context, viewport }).promise;
        if (!disposed) setLoading(false);
      } catch {
        // A missing or unreadable document is not an error page: the officer
        // still needs the extracted values and the forensic finding.
        if (!disposed) onError();
      }
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [fileUri, page, onError]);

  return (
    <>
      {loading ? <Skeleton className="absolute inset-0 h-full w-full" /> : null}
      <canvas ref={canvasRef} className="h-full w-full object-contain" />
    </>
  );
}
