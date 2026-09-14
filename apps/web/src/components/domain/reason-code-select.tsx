'use client';

import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import type { DecisionAction, ReasonCode } from '@/types/domain';
import { cn } from '@/lib/cn';

/**
 * A decision cannot be recorded without a reason code.
 *
 * This is not form validation for its own sake: the reason code, the officer's
 * identity and the evidence set are what turn "the system flagged it but we
 * qualified them anyway" into a documented act of judgement that survives a
 * CVC enquiry three years later.
 */
export function ReasonCodeSelect({
  codes,
  action,
  value,
  onChange,
  id,
}: {
  codes: ReasonCode[];
  action: DecisionAction;
  value: string | null;
  onChange: (code: string) => void;
  id?: string;
}): JSX.Element {
  const applicable = codes.filter((c) => c.applies_to.includes(action));

  return (
    <Select.Root value={value ?? undefined} onValueChange={onChange}>
      <Select.Trigger
        id={id}
        className={cn(
          'inline-flex h-10 w-full items-center justify-between gap-2 rounded-sm border px-3 text-small',
          'border-line-strong bg-surface text-text-primary',
          'data-[placeholder]:text-text-faint',
        )}
        aria-label="Reason code"
      >
        <Select.Value placeholder="Select a reason code…" />
        <Select.Icon>
          <ChevronDown aria-hidden className="h-4 w-4 text-text-faint" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          className="z-[60] max-h-72 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-sm border border-line-strong bg-surface-elevated shadow-overlay"
        >
          <Select.Viewport className="p-1">
            {applicable.map((code) => (
              <Select.Item
                key={code.code}
                value={code.code}
                className={cn(
                  'flex cursor-pointer select-none items-start gap-2 rounded-sm px-2 py-2 text-small outline-none',
                  'data-[highlighted]:bg-surface-2 data-[state=checked]:text-accent',
                )}
              >
                <Select.ItemIndicator className="mt-0.5">
                  <Check aria-hidden className="h-3.5 w-3.5" />
                </Select.ItemIndicator>
                <div className="min-w-0">
                  <span className="font-mono text-caption text-text-faint">{code.code}</span>
                  <Select.ItemText>
                    <span className="ml-2">{code.label}</span>
                  </Select.ItemText>
                </div>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
