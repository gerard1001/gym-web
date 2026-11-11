import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MembershipStatusBadge, PaymentStatusBadge } from './status-badge';

describe('status badges', () => {
  it('always shows a word, not only a colour', () => {
    render(<MembershipStatusBadge status="EXPIRING_SOON" detail="3 days" />);
    expect(screen.getByText('Expiring soon')).toBeInTheDocument();
    expect(screen.getByText('· 3 days')).toBeInTheDocument();
  });

  it('uses the tone for the status', () => {
    const { container } = render(<PaymentStatusBadge status="UNPAID" />);
    expect(container.firstElementChild).toHaveAttribute('data-variant', 'destructive');
  });
});
