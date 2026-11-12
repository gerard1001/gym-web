'use client';

import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { useMemberSearch } from '@/features/members/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatPhone } from '@/lib/format';
import type { MemberRef } from '@/shared';

/** Pick one member to link (search as you type), or clear the link. */
export function MemberLink({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: MemberRef | null;
  onChange: (member: MemberRef | null) => void;
}) {
  const t = useTranslations('tasks.form');
  const [term, setTerm] = useState('');
  const q = useDebouncedValue(term, 250);
  const { data: results = [] } = useMemberSearch(value ? '' : q);

  if (value) {
    return (
      <div className="flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-3 text-body">
        <span className="min-w-0 flex-1 truncate font-semibold">
          {value.fullName}{' '}
          <span className="font-normal text-muted-foreground tabular-nums">{value.memberNumber}</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={t('unlink')}
          onClick={() => onChange(null)}
        >
          <X />
        </Button>
      </div>
    );
  }
  return (
    <div className="relative">
      <InputGroup>
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="search"
          autoComplete="off"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t('memberSearch')}
        />
      </InputGroup>
      {q.trim().length >= 2 && results.length ? (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 divide-y overflow-y-auto rounded-xl border bg-popover shadow-md">
          {results.slice(0, 8).map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted/50"
                onClick={() => {
                  onChange({ id: m.id, fullName: m.fullName, memberNumber: m.memberNumber });
                  setTerm('');
                }}
              >
                <span className="min-w-0 flex-1 truncate font-semibold">{m.fullName}</span>
                <span className="text-caption text-muted-foreground tabular-nums">
                  {formatPhone(m.phone)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
