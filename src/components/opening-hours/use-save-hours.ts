'use client';

import { useBranches, useSetBranchHours } from '@/features/branches/queries';
import { useUpdateTenant } from '@/features/tenant/queries';

import { type DayHours, toDays } from './hours';
import { useHoursSummary } from './opening-hours-editor';

/**
 * Save a branch's weekly hours, then rewrite the gym's public "Opening hours" text from every
 * branch's schedule ("Mon–Fri 05:30–22:00 · Sun closed", one line per branch when there are
 * several). One schedule drives check-in and the public page; nobody types the text twice.
 */
export function useSaveHours() {
  const setHours = useSetBranchHours();
  const updateTenant = useUpdateTenant();
  const { data: branches = [] } = useBranches();
  const summary = useHoursSummary();

  const save = async (branchId: string, days: DayHours[]) => {
    await setHours.mutateAsync({
      id: branchId,
      body: {
        days: days.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          isClosed: d.isClosed,
          opensAt: d.isClosed ? null : d.opensAt,
          closesAt: d.isClosed ? null : d.closesAt,
        })),
      },
    });
    const active = branches.filter((b) => b.status === 'ACTIVE');
    const lines = active.flatMap((b) => {
      if (b.id === branchId) return [{ name: b.name, text: summary(days) }];
      return b.hours.some((h) => h.configured) ? [{ name: b.name, text: summary(toDays(b.hours)) }] : [];
    });
    const text = lines.length === 1 ? lines[0]!.text : lines.map((l) => `${l.name}: ${l.text}`).join('\n');
    // the public text is a convenience: a failure here must not undo the saved hours
    if (text) await updateTenant.mutateAsync({ openingHours: text.slice(0, 500) }).catch(() => undefined);
  };

  return { save, saving: setHours.isPending || updateTenant.isPending };
}
