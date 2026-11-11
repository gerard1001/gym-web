import { describe, expect, it } from 'vitest';

import { cn } from './utils';

describe('cn', () => {
  it('keeps a custom font size next to a text colour', () => {
    expect(cn('text-h1', 'text-foreground')).toBe('text-h1 text-foreground');
  });

  it('lets the later of two font sizes win', () => {
    expect(cn('text-body', 'text-h2')).toBe('text-h2');
  });
});
