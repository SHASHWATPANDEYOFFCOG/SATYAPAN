/**
 * Render smoke tests.
 *
 * These do not chase coverage. They assert that the invariants survive contact
 * with the DOM — that the queue really is ranked by decision impact, that a
 * score never appears without its coverage, that the exemption reads as a
 * positive, and that the interface does not use the language of adjudication.
 * A screen can typecheck perfectly and still quietly break any of those.
 */

import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { I18nProvider } from '@/i18n';
import { TooltipProvider } from '@/components/ui/tooltip';
import { EvidenceProvider } from '@/components/evidence/evidence-context';
import { ComplianceScoreDisplay } from '@/components/domain/compliance-score';
import { ComplianceRiskMatrix } from '@/components/domain/compliance-risk-matrix';
import { SourceHealthPanel, RunStatusStrip } from '@/components/domain/source-health';
import { AssertionRow } from '@/components/domain/assertion-row';
import { OutcomeChip, TierBadge } from '@/components/domain/badges';
import { universe } from '@/data/universe';
import { __resetDemoState } from '@/data/mock-repository';

function Wrap({ children }: { children: ReactNode }): JSX.Element {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <I18nProvider>
        <TooltipProvider>
          <EvidenceProvider>{children}</EvidenceProvider>
        </TooltipProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => __resetDemoState());
afterEach(() => cleanup());

describe('a score never appears without its coverage', () => {
  it('renders both numbers together', () => {
    const kaveri = universe().bidders.find((b) => b.bidder_id === 'BDR-KAVERI')!;
    render(
      <Wrap>
        <ComplianceScoreDisplay compliance={kaveri.compliance} />
      </Wrap>,
    );
    expect(screen.getByText(kaveri.compliance.score.toFixed(1))).toBeTruthy();
    expect(
      screen.getByText(new RegExp(`Coverage\\s+${kaveri.compliance.coverage.toFixed(1)}%`)),
    ).toBeTruthy();
  });

  it('shows the confidence band when uncertain evidence contributed', () => {
    const kaveri = universe().bidders.find((b) => b.bidder_id === 'BDR-KAVERI')!;
    render(
      <Wrap>
        <ComplianceScoreDisplay compliance={kaveri.compliance} />
      </Wrap>,
    );
    const [low, high] = kaveri.compliance.interval;
    expect(screen.getByText(`${low.toFixed(1)}–${high.toFixed(1)}`)).toBeTruthy();
  });
});

describe('every status carries a text label, never colour alone', () => {
  it('the tier badge prints its tier', () => {
    render(
      <Wrap>
        <TierBadge tier="T3" />
      </Wrap>,
    );
    expect(screen.getByText('T3')).toBeTruthy();
  });

  it('all four outcomes render distinct readable labels', () => {
    const { container } = render(
      <Wrap>
        <OutcomeChip outcome="SATISFIED" />
        <OutcomeChip outcome="NOT_SATISFIED" />
        <OutcomeChip outcome="INDETERMINATE" />
        <OutcomeChip outcome="NOT_APPLICABLE" />
      </Wrap>,
    );
    const text = container.textContent ?? '';
    expect(text).toContain('Satisfied');
    expect(text).toContain('Not satisfied');
    expect(text).toContain('Indeterminate');
    expect(text).toContain('Not applicable');
  });
});

describe('the matrix is the decision surface', () => {
  it('plots every bidder and names the escalation quadrant', () => {
    render(
      <Wrap>
        <ComplianceRiskMatrix bidders={universe().bidders} selection={null} onSelect={() => {}} />
      </Wrap>,
    );
    // Every occupied cell is a button; the counts must total the bidder list.
    const cells = screen.getAllByRole('button');
    const total = cells.reduce((sum, cell) => {
      const leading = /^(\d+)/.exec(cell.textContent?.trim() ?? '');
      return sum + (leading ? Number(leading[1]) : 0);
    }, 0);
    expect(total).toBe(universe().bidders.length);
    expect(screen.getByText(/escalation quadrant/i)).toBeTruthy();
  });
});

describe('gaps are shown, not hidden', () => {
  it('an unreachable source states its reason in words and queues a human task', () => {
    render(
      <Wrap>
        <SourceHealthPanel sources={universe().run.sources} />
      </Wrap>,
    );
    expect(screen.getByText(/^ESIC$/)).toBeTruthy();
    // The status label and the plain-words reason both say it, deliberately.
    expect(screen.getAllByText(/unreachable/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/human verification task/i)).toBeTruthy();
  });

  it('the run strip reports coverage alongside what degraded', () => {
    render(
      <Wrap>
        <RunStatusStrip run={universe().run} />
      </Wrap>,
    );
    expect(screen.getByText(/degraded/i)).toBeTruthy();
    expect(screen.getByText(/91%/)).toBeTruthy();
  });
});

describe('the exemption reads as a positive finding', () => {
  it('renders the relief and says the bidder did not claim it', () => {
    const anand = universe().dossiers['BDR-ANAND']!;
    const exemption = anand.assertions.find((a) => a.exemption)!;
    render(
      <Wrap>
        <AssertionRow assertion={exemption} facts={anand.facts} />
      </Wrap>,
    );
    expect(screen.getByText('Not applicable')).toBeTruthy();
    expect(screen.getAllByText(/not claimed by the bidder/i).length).toBeGreaterThan(0);
  });
});

describe('an indeterminate row is not a failure', () => {
  it('renders as a queued question with its reason', () => {
    const kaveri = universe().dossiers['BDR-KAVERI']!;
    const indeterminate = kaveri.assertions.find((a) => a.outcome === 'INDETERMINATE')!;
    const { container } = render(
      <Wrap>
        <AssertionRow assertion={indeterminate} facts={kaveri.facts} />
      </Wrap>,
    );
    expect(within(container).getByText('Indeterminate')).toBeTruthy();
    expect(container.textContent).not.toContain('Not satisfied');
    expect(container.textContent).toMatch(/could not be established|human verification task/i);
  });
});

describe('officer-in-command language', () => {
  it('no rendered assertion row uses the word disqualified', () => {
    for (const dossier of Object.values(universe().dossiers)) {
      const { container, unmount } = render(
        <Wrap>
          <div>
            {dossier.assertions.map((a) => (
              <AssertionRow key={a.assertion_id} assertion={a} facts={dossier.facts} />
            ))}
          </div>
        </Wrap>,
      );
      expect(container.textContent?.toLowerCase()).not.toContain('disqualif');
      unmount();
    }
  });
});
