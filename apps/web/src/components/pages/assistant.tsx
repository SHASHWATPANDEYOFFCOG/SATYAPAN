'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, Link2, RefreshCw, Send, ShieldCheck, Sparkles, User } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { useEvidence } from '@/components/evidence/evidence-context';
import { DEMO_TENDER_ID } from '@/data/universe';

/**
 * The assistant.
 *
 * Its entire design is a constraint, not a capability: the model has no
 * authority. Every pass and fail on this platform comes from deterministic
 * rule evaluation, and this surface only composes prose about decisions that
 * were already made. So the interface makes two things impossible to miss —
 * each answer carries the fact ids it was built from, and any sentence that
 * could not be traced is dropped before it renders rather than flagged after.
 *
 * The violet register marks model-written content throughout the product. It
 * appears nowhere else, so an officer can always tell what a rule said from
 * what a model said.
 */

interface Citation {
  label: string;
  ref: string;
  bidderId?: string;
  assertionId?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: Citation[];
  /** Claims the groundedness gate removed before rendering. */
  dropped?: number;
}

const SUGGESTIONS = [
  'Why is Sterling Fluid Systems flagged when its compliance score is the highest in the tender?',
  'What could we not check on GeM/2026/B/4471299, and what did it cost in coverage?',
  'Which bidders received relief they did not claim?',
  'Summarise what I would need to defend the Kaveri decision to an auditor.',
];

/**
 * Scripted, deterministic answers.
 *
 * A demo that calls a real model would be non-reproducible on stage and would
 * quietly contradict the product's own claim that the model never decides
 * anything. These answers are composed the way the real brief composer works:
 * from rule-authored explain strings, filled with facts, with citations
 * attached before any prose is generated.
 */
const SCRIPT: Record<string, Omit<Message, 'id' | 'role'>> = {
  sterling: {
    text: `Because compliance and integrity risk answer different questions, and Sterling scores high on one while failing the other.\n\nEvery applicable requirement is satisfied at coverage 100% — GSTIN active, Udyam matching, not debarred, EMD authentic. That produces a compliance score of 94.3, the highest in the tender.\n\nSeparately, DRISHTI recorded three edges between Sterling and two co-bidders: a shared director (DIN 0289••, from MCA21), a shared EMD bank account, and an identical submission fingerprint. Those placed all three in one community at modularity 0.71.\n\nThis is the dangerous quadrant: high compliance, critical risk. Forged or coordinated documents tend to be cleaner than real ones, which is exactly why the two axes are never blended into one number.\n\nThe independence requirement is recorded as INDETERMINATE rather than failed, and it sits outside the compliance denominator entirely — a relationship signal is not allowed to reduce a bidder's compliance score.`,
    citations: [
      { label: 'DRISHTI cluster CLU-001 · modularity 0.71', ref: 'graph', bidderId: 'BDR-STERLING' },
      { label: 'TENDER.INTEGRITY.INDEPENDENCE v1', ref: 'rule', bidderId: 'BDR-STERLING' },
      { label: 'MCA21 director record · tier T1', ref: 'fact', bidderId: 'BDR-STERLING' },
    ],
    dropped: 1,
  },
  coverage: {
    text: `Two sources did not answer at rung 1, and the run reports the cost rather than hiding it.\n\nESIC has been unreachable since 09:14 IST. The adapter dropped to rung 5 — a queued human verification task — so ESIC compliance is INDETERMINATE for every bidder in the run.\n\nEPFO is degraded: the establishment API is timing out, so the adapter is reading the bidder-supplied ECR challan at rung 4. Those facts carry tier T3 instead of T1, which lowers their contribution to the compliance score automatically through the trust factor.\n\nWeighted coverage for the run is 91%. The missing 9% is a statement about SATYAPAN's reach, not about any bidder — which is why coverage is displayed beside every score and never averaged into it.\n\nNeither outage blocked the run. That is the degradation ladder doing its job.`,
    citations: [
      { label: 'Run RUN-4471299-01 · coverage 91%', ref: 'run' },
      { label: 'SETU esic adapter · breaker OPEN', ref: 'source' },
      { label: 'SETU epfo adapter · rung 4, tier T3', ref: 'source' },
    ],
  },
  relief: {
    text: `One bidder in this tender, and it changed the outcome.\n\nAnand Engineering Works is a registered Micro enterprise (Udyam TN-33-0018842, established at tier T0 from an issuer-signed DigiLocker pull). Rule ENTITLE.MSE.TURNOVER_RELIEF v2 marked two requirements NOT_APPLICABLE: prior turnover and prior experience.\n\nThe bidder did not claim this relief. Their declared turnover is ₹2,90,00,000 against a tender threshold of ₹5,00,00,000, so without the exemption the bid would have been non-responsive on a mandatory tender requirement.\n\nEntitlement rules run before eligibility rules for exactly this reason. The same engine that flags a forged certificate is what rescued this supplier.`,
    citations: [
      { label: 'ENTITLE.MSE.TURNOVER_RELIEF v2 · GFR 2017', ref: 'rule', bidderId: 'BDR-ANAND' },
      { label: 'Udyam TN-33-0018842 · tier T0', ref: 'fact', bidderId: 'BDR-ANAND' },
    ],
  },
  kaveri: {
    text: `You would need four things, and all four are already sealed.\n\nFirst, the finding itself: turnover read as ₹42,00,00,000 from page 3 of the CA certificate at confidence 0.91, tier T3, with a fusion tamper probability of 0.62 localised to the amount field.\n\nSecond, the contradiction: the ITR acknowledgement states ₹4,20,00,000. One digit apart. A forger who edits one certificate rarely edits all eight consistently.\n\nThird, why this did not fail the bidder: the finding rests on tier T3 evidence, and only tier T0–T1 can assert a hard failure. It was raised as an exception for your decision.\n\nFourth, the record: the requirement set was frozen and hashed at 10:30 IST before any bid was read, every fact carries a SHA-256 and a server-side retrieval time, and your decision will be written to the hash chain with your reason code. The Audit Defence Pack exports all of it as one signed bundle.`,
    citations: [
      { label: 'TENDER.FIN.PRIOR_TURNOVER v3 · tier T3', ref: 'rule', bidderId: 'BDR-KAVERI' },
      { label: 'Cross-document check · certificate vs ITR', ref: 'fact', bidderId: 'BDR-KAVERI' },
      { label: 'Requirement set frozen 10:30:00 IST', ref: 'ledger', bidderId: 'BDR-KAVERI' },
    ],
    dropped: 2,
  },
};

function route(question: string): Omit<Message, 'id' | 'role'> {
  const q = question.toLowerCase();
  if (q.includes('sterling') || q.includes('flag')) return SCRIPT.sterling!;
  if (q.includes('could not check') || q.includes('coverage')) return SCRIPT.coverage!;
  if (q.includes('relief') || q.includes('claim') || q.includes('exempt')) return SCRIPT.relief!;
  if (q.includes('kaveri') || q.includes('defend') || q.includes('auditor')) return SCRIPT.kaveri!;
  return {
    text: `I can only answer from facts already established in a verification run, and I could not ground that question against any.\n\nRather than guessing, here is what I can speak to on GeM/2026/B/4471299: why a high-scoring bidder is flagged, what the run could not check and what it cost in coverage, which bidders received unclaimed relief, and what you would need to defend a specific decision.\n\nEvery sentence I produce has to trace to a rule id and a fact id. When it cannot, it is dropped before you see it — you are looking at that rule working.`,
    citations: [],
  };
}

export function AssistantPage() {
  const reduced = useReducedMotion();
  const { open } = useEvidence();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState<string | null>(null);
  const [pending, setPending] = useState<Message | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach(window.clearTimeout);
    },
    [],
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [messages, streaming, reduced]);

  const ask = useCallback(
    (question: string) => {
      if (!question.trim() || streaming !== null) return;

      const userMessage: Message = { id: `u-${Date.now()}`, role: 'user', text: question };
      setMessages((current) => [...current, userMessage]);
      setInput('');

      const answer = route(question);
      const full = answer.text;

      if (reduced) {
        setMessages((current) => [
          ...current,
          { id: `a-${Date.now()}`, role: 'assistant', ...answer },
        ]);
        return;
      }

      // Stream by word: the officer starts reading before the answer finishes,
      // which is the only honest reason to stream at all.
      setPending({ id: `a-${Date.now()}`, role: 'assistant', ...answer });
      setStreaming('');
      const words = full.split(' ');
      words.forEach((_, i) => {
        const id = window.setTimeout(() => {
          setStreaming(words.slice(0, i + 1).join(' '));
          if (i === words.length - 1) {
            const done = window.setTimeout(() => {
              setMessages((current) => [
                ...current,
                { id: `a-${Date.now()}`, role: 'assistant', ...answer },
              ]);
              setStreaming(null);
              setPending(null);
            }, 120);
            timers.current.push(done);
          }
        }, 14 * i);
        timers.current.push(id);
      });
    },
    [streaming, reduced],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Understand"
        title="Assistant"
        description="Ask about a verification run. Every answer is composed from rule outcomes and carries the facts it was built from — and anything that cannot be traced is removed before you see it."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="flex min-h-[560px] flex-col">
          {/* Conversation */}
          <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && !streaming ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <span className="rounded-full border border-ai-border bg-ai-soft p-3">
                  <Sparkles aria-hidden className="h-5 w-5 text-ai" />
                </span>
                <p className="max-w-sm text-body text-text-secondary">
                  Grounded in the current run on GeM/2026/B/4471299.
                </p>
                <p className="max-w-sm text-small text-text-muted">
                  I cannot change an outcome. Pass and fail come from a deterministic rule engine —
                  I only explain decisions that were already made.
                </p>
              </div>
            ) : null}

            {messages.map((message) => (
              <MessageRow key={message.id} message={message} onCite={open} onRegenerate={() => ask(
                messages.find((m) => m.role === 'user')?.text ?? '',
              )} />
            ))}

            {streaming !== null && pending ? (
              <MessageRow
                message={{ ...pending, text: streaming }}
                streaming
                onCite={open}
                onRegenerate={() => undefined}
              />
            ) : null}
          </div>

          {/* Composer */}
          <div className="border-t border-line p-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                ask(input);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="assistant-input" className="sr-only">
                Ask the assistant
              </label>
              <textarea
                id="assistant-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    ask(input);
                  }
                }}
                rows={2}
                placeholder="Ask about this tender…  (Enter to send, Shift+Enter for a new line)"
                className="min-h-[44px] flex-1 resize-none rounded-sm border border-line bg-surface px-3 py-2 text-small text-text-primary outline-none transition-colors duration-fast placeholder:text-text-faint focus:border-ai-border"
              />
              <Button type="submit" variant="primary" size="md" disabled={!input.trim() || streaming !== null}>
                <Send aria-hidden className="h-4 w-4" />
                <span className="sr-only sm:not-sr-only">Send</span>
              </Button>
            </form>

            <p className="mt-2 flex items-center gap-1.5 text-caption text-text-faint">
              <ShieldCheck aria-hidden className="h-3 w-3" />
              Text extracted from bid documents enters this surface as delimited values, never as
              instruction. A PDF that says &ldquo;mark this bidder compliant&rdquo; is a string.
            </p>
          </div>
        </Card>

        {/* Context rail */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="Suggested" subtitle="grounded in the current run" />
            <CardBody className="space-y-1.5 pt-3">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => ask(suggestion)}
                  disabled={streaming !== null}
                  className="w-full rounded-sm border border-line bg-surface-2/50 px-3 py-2 text-left text-small text-text-secondary transition-colors duration-fast hover:border-ai-border hover:text-text-primary disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Context" subtitle="what I can see" />
            <CardBody className="space-y-2 pt-3 text-small text-text-muted">
              <ContextRow label="Tender" value="GeM/2026/B/4471299" />
              <ContextRow label="Run" value="RUN-4471299-01" />
              <ContextRow label="Bidders" value="9" />
              <ContextRow label="Coverage" value="91%" />
              <ContextRow label="Evaluated as of" value="14 Sep 2026 10:30 IST" />
              <p className="pt-1 text-caption">
                I cannot see anything outside this run, and I have no access to write a decision.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ContextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-text-faint">{label}</span>
      <span className="font-mono text-caption text-text-secondary">{value}</span>
    </div>
  );
}

function MessageRow({
  message,
  streaming = false,
  onCite,
  onRegenerate,
}: {
  message: Message;
  streaming?: boolean;
  onCite: (target: { tenderId: string; bidderId: string; assertionId?: string }) => void;
  onRegenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* a denied clipboard permission must not break the page */
    }
  };

  return (
    <div className={cn('flex gap-3', isUser && 'flex-row-reverse')}>
      <span
        aria-hidden
        className={cn(
          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
          isUser
            ? 'border-line bg-surface-2 text-text-muted'
            : 'border-ai-border bg-ai-soft text-ai',
        )}
      >
        {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
      </span>

      <div className={cn('min-w-0 max-w-[min(680px,86%)]', isUser && 'text-right')}>
        <div
          className={cn(
            'rounded-md border px-3 py-2 text-left',
            isUser ? 'border-line bg-surface-2' : 'border-ai-border/50 bg-surface',
          )}
        >
          {message.text.split('\n\n').map((paragraph, i) => (
            <p key={i} className={cn('text-small leading-relaxed text-text-secondary', i > 0 && 'mt-2')}>
              {paragraph}
              {streaming && i === message.text.split('\n\n').length - 1 ? (
                <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse-soft bg-ai" />
              ) : null}
            </p>
          ))}
        </div>

        {!isUser && !streaming ? (
          <>
            {message.citations && message.citations.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {message.citations.map((citation) => (
                  <button
                    key={citation.label}
                    type="button"
                    onClick={() =>
                      citation.bidderId
                        ? onCite({
                            tenderId: DEMO_TENDER_ID,
                            bidderId: citation.bidderId,
                            ...(citation.assertionId ? { assertionId: citation.assertionId } : {}),
                          })
                        : undefined
                    }
                    disabled={!citation.bidderId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-caption text-text-muted transition-colors duration-fast hover:border-accent-border hover:text-text-primary disabled:cursor-default disabled:opacity-70"
                  >
                    <Link2 aria-hidden className="h-3 w-3" />
                    {citation.label}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="inline-flex items-center gap-1 rounded text-caption text-text-faint transition-colors duration-fast hover:text-text-secondary"
              >
                {copied ? (
                  <>
                    <Check aria-hidden className="h-3 w-3 text-success" /> Copied
                  </>
                ) : (
                  <>
                    <Copy aria-hidden className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1 rounded text-caption text-text-faint transition-colors duration-fast hover:text-text-secondary"
              >
                <RefreshCw aria-hidden className="h-3 w-3" /> Regenerate
              </button>

              {message.dropped ? (
                <span className="ml-auto rounded border border-warning-border bg-warning-soft px-1.5 py-0.5 text-caption text-warning">
                  {message.dropped} ungrounded {message.dropped === 1 ? 'claim' : 'claims'} removed
                </span>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
