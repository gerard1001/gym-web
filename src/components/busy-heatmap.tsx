'use client';

import { useTranslations } from 'next-intl';

/** Weekday 1 = Monday … 7 = Sunday, hour 0–23 (gym time). */
type Cell = { weekday: number; hour: number; visits: number };

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

/**
 * Busy times: rows Monday–Sunday, columns by hour (05:00–22:00, widened if visits fall outside),
 * darker = more visits. Names the busiest slot.
 */
export function BusyHeatmap({ cells }: { cells: Cell[] }) {
  const t = useTranslations('busy');
  const tw = useTranslations('calendar.weekdays');
  const visits = new Map(cells.map((c) => [`${c.weekday}-${c.hour}`, c.visits]));
  const max = Math.max(1, ...cells.map((c) => c.visits));
  const busiest = cells.reduce<Cell | null>((b, c) => (!b || c.visits > b.visits ? c : b), null);
  const firstHour = Math.min(5, ...cells.map((c) => c.hour));
  const lastHour = Math.max(22, ...cells.map((c) => c.hour));
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => firstHour + i);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="overline">{t('title')}</p>
        {busiest ? (
          <p className="text-caption font-semibold">
            {t('busiest', { day: tw(WEEKDAYS[busiest.weekday - 1]!), hour: hourLabel(busiest.hour) })}
          </p>
        ) : null}
      </div>
      <div className="scroll-subtle overflow-x-auto pb-1">
        <table className="border-separate border-spacing-[3px]">
          <thead>
            <tr>
              <th />
              {hours.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="w-6 text-center text-[0.625rem] font-normal text-muted-foreground"
                >
                  {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
                  <span className="sr-only">{hourLabel(h)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WEEKDAYS.map((w, i) => (
              <tr key={w}>
                <th scope="row" className="pr-1 text-left text-caption font-normal text-muted-foreground">
                  {tw(w)}
                </th>
                {hours.map((h) => {
                  const v = visits.get(`${i + 1}-${h}`) ?? 0;
                  return (
                    <td
                      key={h}
                      title={`${tw(w)} ${hourLabel(h)}: ${t('visits', { count: v })}`}
                      className="h-6 w-6 rounded-[4px]"
                      style={{
                        background: v
                          ? `color-mix(in oklab, var(--chart-1) ${Math.round(20 + (v / max) * 80)}%, transparent)`
                          : 'var(--muted)',
                      }}
                    >
                      <span className="sr-only">{v}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
        {t('less')}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <span
            key={f}
            className="size-3 rounded-[3px]"
            style={{
              background: f
                ? `color-mix(in oklab, var(--chart-1) ${Math.round(20 + f * 80)}%, transparent)`
                : 'var(--muted)',
            }}
          />
        ))}
        {t('more')}
      </p>
    </div>
  );
}
