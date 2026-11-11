'use client';

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';

/**
 * Phone number typed the way people say it ("0788 123 456" or "788 123 456"). The shared
 * phoneSchema normalises it to +250… for Rwanda, or accepts a full +country number.
 */
export function PhoneInput({ className, ...props }: React.ComponentProps<typeof InputGroupInput>) {
  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <InputGroupText className="font-semibold text-foreground">
          <span aria-hidden>🇷🇼</span> +250
        </InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="788 123 456"
        {...props}
      />
    </InputGroup>
  );
}
