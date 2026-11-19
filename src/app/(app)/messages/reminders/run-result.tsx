'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import type { ReminderRunResult } from '@/shared';

/** What a run (or a preview) did, rule by rule. */
export function RunResultDialog({ result, onClose }: { result: ReminderRunResult; onClose: () => void }) {
  const t = useTranslations('messaging.reminders.result');
  const tt = useTranslations('messaging.reminders.triggers');
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={result.dryRun ? t('previewTitle') : t('runTitle')}
      description={result.dryRun ? t('previewBody') : t('runBody')}
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        {!result.rules.length ? <p className="text-body text-muted-foreground">{t('noRules')}</p> : null}
        {result.rules.map((r) => {
          const counts = result.dryRun
            ? [[t('due'), r.candidates - r.alreadySent - r.waiting]]
            : [
                [t('sent'), r.sent],
                [t('failed'), r.failed],
                [t('skipped'), r.skipped],
                [t('retryLater'), r.retryLater],
              ];
          return (
            <section key={r.ruleId} className="space-y-2 rounded-xl border p-3">
              <p className="font-semibold">{tt(`${r.trigger}.when`, { days: r.days })}</p>
              <div className="flex flex-wrap gap-1.5">
                {counts.map(([label, n]) => (
                  <Badge key={String(label)} variant={Number(n) ? 'info' : 'secondary'}>
                    {label} · {n}
                  </Badge>
                ))}
                {r.alreadySent ? (
                  <Badge variant="secondary">
                    {t('alreadySent')} · {r.alreadySent}
                  </Badge>
                ) : null}
                {r.waiting ? (
                  <Badge variant="secondary">
                    {t('waiting')} · {r.waiting}
                  </Badge>
                ) : null}
              </div>
              {r.note ? <p className="text-caption text-warning-soft-foreground">{r.note}</p> : null}
              {result.dryRun && r.preview.length ? (
                <ul className="divide-y rounded-lg bg-muted/40">
                  {r.preview.map((p) => (
                    <li key={p.member.id} className="space-y-0.5 px-3 py-2">
                      <p className="flex flex-wrap items-center gap-2 text-caption">
                        <Link href={`/members/${p.member.id}`} className="font-semibold hover:underline">
                          {p.member.fullName}
                        </Link>
                        {p.channel ? (
                          <Badge variant="secondary">{p.channel === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}</Badge>
                        ) : (
                          <Badge variant="warning">{t('unreachable')}</Badge>
                        )}
                      </p>
                      <p className="text-caption text-muted-foreground">{p.text}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </ResponsiveDialog>
  );
}
