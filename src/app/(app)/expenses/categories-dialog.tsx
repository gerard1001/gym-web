'use client';

import { Plus, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCategoryMutations, useExpenseCategories } from '@/features/expenses/queries';
import { errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import type { ExpenseCategory } from '@/shared';

/** Add, rename and turn off expense categories (expenses.manage). */
export function CategoriesDialog({ trigger }: { trigger: React.ReactNode }) {
  const t = useTranslations('expenses.categories');
  const [open, setOpen] = useState(false);
  const { data: categories, isPending } = useExpenseCategories(true, open);
  const m = useCategoryMutations();
  const [name, setName] = useState('');
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const add = () =>
    m.create.mutate(name.trim(), {
      onSuccess: (c) => {
        toast.success(t('added', { name: c.name }));
        setName('');
      },
      onError,
    });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={trigger}
      title={t('title')}
      description={t('subtitle')}
    >
      <div className="space-y-4">
        <form
          className="flex gap-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (name.trim().length >= 2) add();
          }}
        >
          <Input
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            placeholder={t('newPlaceholder')}
            aria-label={t('new')}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={name.trim().length < 2}
            loading={m.create.isPending}
          >
            {m.create.isPending ? null : <Plus data-icon="inline-start" />} {t('add')}
          </Button>
        </form>
        {isPending || !categories ? (
          <Skeleton className="h-32" />
        ) : !categories.length ? (
          <div className="space-y-3 rounded-xl border border-dashed p-4 text-center">
            <p className="text-body text-muted-foreground">{t('empty')}</p>
            <Button
              variant="pop"
              loading={m.starter.isPending}
              onClick={() =>
                m.starter.mutate(undefined, { onSuccess: () => toast.success(t('starterAdded')), onError })
              }
            >
              {m.starter.isPending ? null : <Sparkles data-icon="inline-start" />} {t('starter')}
            </Button>
          </div>
        ) : (
          <ul className="max-h-[45dvh] divide-y overflow-y-auto rounded-xl border">
            {categories.map((c) => (
              <CategoryRow key={c.id} category={c} />
            ))}
          </ul>
        )}
      </div>
    </ResponsiveDialog>
  );
}

function CategoryRow({ category: c }: { category: ExpenseCategory }) {
  const t = useTranslations('expenses.categories');
  const { update } = useCategoryMutations();
  const [name, setName] = useState(c.name);
  const onError = (err: unknown) => {
    setName(c.name);
    toast.error(errorMessage(err));
  };
  const rename = () => {
    const next = name.trim();
    if (next.length < 2 || next === c.name) return setName(c.name);
    update.mutate(
      { id: c.id, body: { name: next } },
      { onSuccess: () => toast.success(t('renamed')), onError },
    );
  };
  return (
    <li className={cn('flex items-center gap-3 px-3 py-2', !c.isActive && 'opacity-60')}>
      <Input
        value={name}
        onChange={(ev) => setName(ev.target.value)}
        onBlur={rename}
        onKeyDown={(ev) => ev.key === 'Enter' && (ev.currentTarget as HTMLInputElement).blur()}
        aria-label={t('rename')}
        className="h-8 flex-1 border-transparent bg-transparent shadow-none hover:border-input"
      />
      <label className="flex items-center gap-2 text-caption font-semibold">
        <Switch
          checked={c.isActive}
          onCheckedChange={(isActive) => update.mutate({ id: c.id, body: { isActive } }, { onError })}
        />
        {c.isActive ? t('active') : t('off')}
      </label>
    </li>
  );
}
