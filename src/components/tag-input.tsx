'use client';

import { X } from 'lucide-react';
import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** Short tags: type and press Enter (or comma) to add; × removes. Case-insensitive duplicates are ignored. */
export function TagInput({
  value,
  onChange,
  max,
  placeholder,
  removeLabel,
  id,
  className,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  max: number;
  placeholder: string;
  /** e.g. (tag) => `Remove ${tag}` */
  removeLabel: (tag: string) => string;
  id?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState('');
  const add = (text = draft) => {
    const tag = text.replace(/,$/, '').trim();
    if (tag.length >= 2 && value.length < max && !value.some((v) => v.toLowerCase() === tag.toLowerCase()))
      onChange([...value, tag]);
    setDraft('');
  };
  return (
    <div className={cn('flex flex-wrap items-center gap-2 rounded-xl p-2 ring-1 ring-input', className)}>
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-accent pr-1 pl-3 text-caption font-semibold"
        >
          {tag}
          <button
            type="button"
            aria-label={removeLabel(tag)}
            className="grid size-5 place-items-center rounded-full hover:bg-background"
            onClick={() => onChange(value.filter((v) => v !== tag))}
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      {value.length < max ? (
        <Input
          id={id}
          value={draft}
          onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => add()}
          placeholder={placeholder}
          className="h-7 min-w-32 flex-1 border-0 px-1 shadow-none focus-visible:ring-0"
        />
      ) : null}
    </div>
  );
}
