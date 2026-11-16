'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '@/shared';

const UNSET = 'unset';

/**
 * Pick one of GymPin's languages, each shown in its own name ("Ikinyarwanda", "Français").
 * With `unsetLabel`, the first option means "none of its own" (null), e.g. "Gym default".
 */
export function LanguageSelect({
  id,
  value,
  onChange,
  unsetLabel,
  disabled,
  className,
}: {
  id?: string;
  value: Language | null;
  onChange: (value: Language | null) => void;
  unsetLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Select
      value={value ?? UNSET}
      disabled={disabled}
      onValueChange={(v) => onChange(v === UNSET ? null : (v as Language))}
    >
      <SelectTrigger id={id} className={className ?? 'w-full'}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {unsetLabel ? <SelectItem value={UNSET}>{unsetLabel}</SelectItem> : null}
        {LANGUAGES.map((l) => (
          <SelectItem key={l} value={l} lang={l}>
            {LANGUAGE_NAMES[l]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
