'use client';

import { useState } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTheme } from '@/hooks/useTheme';
import { useI18n, LOCALE_LABELS, type Locale } from '@/i18n';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/cards';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

/**
 * Settings.
 *
 * Intentionally the least decorated page in the product. No ambient glow, no
 * cursor highlight, no animated numbers. Restraint here signals maturity: a
 * configuration screen that tries to impress is a configuration screen someone
 * will be nervous to change.
 */
export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useI18n();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const [notify, setNotify] = useState({
    critical: true,
    degraded: true,
    digest: false,
    fairness: true,
  });

  const apiKey = 'sk_satyapan_demo_0000_replace_in_live_mode';

  const copyKey = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // A denied clipboard permission must not break the page.
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader eyebrow="Govern" title="Settings" />

      <Section id="profile" title="Profile">
        <Row label="Name" value="R. Menon" />
        <Row label="Role" value="Procurement Officer" />
        <Row label="Unit" value="CPCL Manali" />
        <Row label="Identity provider" value="Keycloak (OIDC), federated with the departmental IdP" />
        <p className="text-small text-text-muted">
          Your identity comes from the department&apos;s directory. SATYAPAN does not own user
          accounts and cannot change them — it records which identity took which action.
        </p>
      </Section>

      <Section id="appearance" title="Appearance">
        <Field label="Theme">
          <div className="flex gap-2">
            {(['dark', 'light'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTheme(option)}
                aria-pressed={theme === option}
                className={cn(
                  'min-h-[40px] rounded-sm border px-3 text-small capitalize transition-colors duration-fast',
                  theme === option
                    ? 'border-accent-border bg-accent-soft text-text-primary'
                    : 'border-line text-text-muted hover:border-line-strong',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Language">
          <div className="flex gap-2">
            {(Object.keys(LOCALE_LABELS) as Locale[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setLocale(option)}
                aria-pressed={locale === option}
                className={cn(
                  'min-h-[40px] rounded-sm border px-3 text-small transition-colors duration-fast',
                  locale === option
                    ? 'border-accent-border bg-accent-soft text-text-primary'
                    : 'border-line text-text-muted hover:border-line-strong',
                )}
              >
                {LOCALE_LABELS[option]}
              </button>
            ))}
          </div>
        </Field>

        <p className="text-small text-text-muted">
          Both themes are complete. Light is not an afterthought — dossiers get printed into
          procurement files, and the print stylesheet drops colour dependence entirely.
        </p>
      </Section>

      <Section id="notifications" title="Notifications">
        {[
          {
            key: 'critical' as const,
            label: 'Critical exceptions on my tenders',
            detail: 'Knock-out gates and integrity findings.',
          },
          {
            key: 'degraded' as const,
            label: 'A source degrades or becomes unreachable',
            detail: 'Because it changes what your coverage figure is worth.',
          },
          {
            key: 'digest' as const,
            label: 'Daily digest',
            detail: 'One summary at 08:00 IST instead of individual alerts.',
          },
          {
            key: 'fairness' as const,
            label: 'Fairness threshold breached',
            detail: 'An exception-rate gap by enterprise class. Treated as a platform defect.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-sm border border-line px-3 py-2 transition-colors duration-fast hover:border-line-strong"
          >
            <input
              type="checkbox"
              checked={notify[item.key]}
              onChange={(event) => setNotify((c) => ({ ...c, [item.key]: event.target.checked }))}
              className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]"
            />
            <span className="min-w-0">
              <span className="block text-small text-text-primary">{item.label}</span>
              <span className="block text-caption text-text-muted">{item.detail}</span>
            </span>
          </label>
        ))}
      </Section>

      <Section id="security" title="Security">
        <Row label="Multi-factor authentication" value="Required for officer roles" />
        <Row label="Session" value="Terminates at the DMZ; the application zone is never directly reachable" />
        <Row label="Read access" value="Logged — viewing a dossier is itself a ledger entry" />
        <p className="text-small text-text-muted">
          Aadhaar is never collected, never stored and never displayed anywhere in this product.
          DigiLocker interaction is token-based against a scoped consent artefact.
        </p>
      </Section>

      <Section id="integrations" title="Integrations">
        <Row label="Live sources" value="4 of 16" />
        <Row label="Sandbox sources" value="12 of 16 — mock portals returning real response shapes" />
        <Row label="Consent broker" value="DigiLocker partner registration pending" />
        <p className="text-small text-text-muted">
          Moving a source from sandbox to live changes a base URL and a credential. It changes no
          code and no screen.
        </p>
      </Section>

      <Section id="api" title="API">
        <Field label="Demo key">
          <div className="flex items-center gap-2">
            <code className="break-anywhere flex-1 rounded-sm border border-line bg-surface-2 px-3 py-2 font-mono text-caption text-text-secondary">
              {apiKey}
            </code>
            <Button variant="outline" size="sm" onClick={() => void copyKey()}>
              {copied ? (
                <Check aria-hidden className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy aria-hidden className="h-3.5 w-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </Field>
        <p className="flex items-start gap-2 text-small text-text-muted">
          <KeyRound aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          In live mode, credentials come from HashiCorp Vault with short-lived, per-source leases.
          Nothing sits in an environment file and nothing sits in the repository.
        </p>
      </Section>

      <Section id="team" title="Team">
        {[
          { name: 'R. Menon', role: 'Procurement Officer', unit: 'CPCL Manali' },
          { name: 'A. Krishnamurthy', role: 'Procurement Officer', unit: 'CPCL Cauvery Basin' },
          { name: 'S. Iyer', role: 'Policy owner — rule library', unit: 'CPCL Manali' },
          { name: 'Vigilance desk', role: 'Read-only and escalations', unit: 'CPCL' },
        ].map((member) => (
          <div
            key={member.name}
            className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line px-3 py-2"
          >
            <div>
              <p className="text-small text-text-primary">{member.name}</p>
              <p className="text-caption text-text-muted">{member.unit}</p>
            </div>
            <span className="rounded border border-line px-1.5 py-0.5 text-caption text-text-muted">
              {member.role}
            </span>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            toast({
              tone: 'info',
              title: 'Managed in the departmental directory',
              detail: 'Roles are federated; SATYAPAN reads them rather than owning them.',
            })
          }
        >
          Manage roles
        </Button>
      </Section>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <Card>
        <CardHeader title={title} />
        <CardBody className="space-y-3 pt-3">{children}</CardBody>
      </Card>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2 last:border-0">
      <span className="text-small text-text-muted">{label}</span>
      <span className="text-small text-text-primary">{value}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-small font-medium text-text-secondary">{label}</p>
      {children}
    </div>
  );
}
