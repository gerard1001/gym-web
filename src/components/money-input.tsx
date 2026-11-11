'use client';

import { useState } from 'react';

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { currencyDecimals, fromMinorUnits, toMinorUnits } from '@/shared';

/**
 * Money typed as people write it ("30,000" or "12.50"); the value is integer minor units,
 * like the backend. Shows thousands separators once the field loses focus.
 */
export function MoneyInput({
  value,
  onChange,
  currency = 'RWF',
  className,
  ...props
}: Omit<React.ComponentProps<typeof InputGroupInput>, 'value' | 'onChange' | 'type'> & {
  value: number | null | undefined;
  onChange: (minor: number | null) => void;
  currency?: string;
}) {
  const format = (minor: number | null | undefined) =>
    minor == null
      ? ''
      : new Intl.NumberFormat('en-US', {
          minimumFractionDigits: currencyDecimals(currency),
          maximumFractionDigits: currencyDecimals(currency),
        }).format(fromMinorUnits(minor, currency));

  const [text, setText] = useState(() => format(value));
  const [focused, setFocused] = useState(false);
  // Follow outside changes (form reset, prefill) while not typing.
  const shown = focused ? text : format(value);

  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <InputGroupText className="font-semibold text-link">{currency}</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        inputMode={currencyDecimals(currency) ? 'decimal' : 'numeric'}
        className="font-semibold tabular-nums"
        value={shown}
        onFocus={() => {
          setText(value == null ? '' : String(fromMinorUnits(value, currency)));
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          setText(e.target.value);
          const raw = e.target.value.trim();
          onChange(raw === '' ? null : toMinorUnits(raw, currency));
        }}
        {...props}
      />
    </InputGroup>
  );
}
