'use client';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan } from '@/features/auth/queries';

import { ClassDialog } from './class-dialog';
import { ClassesList } from './classes-list';
import { Timetable } from './timetable';

const VIEWS = ['timetable', 'classes'] as const;

/** The week's timetable (everyone with members.view) and the classes themselves (classes.manage plans them). */
export function ClassesPage() {
  const t = useTranslations('classes');
  const canManage = useCan('classes.manage');
  const [{ view }, setParams] = useQueryStates(
    { view: parseAsStringLiteral(VIEWS).withDefault('timetable') },
    { history: 'replace' },
  );
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canManage ? (
            <Button variant="pop" onClick={() => setCreating(true)}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          ) : null
        }
      />
      <Tabs
        value={view}
        onValueChange={(v) => void setParams({ view: v === 'timetable' ? null : (v as 'classes') })}
      >
        <TabsList>
          <TabsTrigger value="timetable">{t('tabs.timetable')}</TabsTrigger>
          <TabsTrigger value="classes">{t('tabs.classes')}</TabsTrigger>
        </TabsList>
        <TabsContent value="timetable" className="mt-4">
          <Timetable onCreateClass={canManage ? () => setCreating(true) : undefined} />
        </TabsContent>
        <TabsContent value="classes" className="mt-4">
          <ClassesList onCreate={canManage ? () => setCreating(true) : undefined} />
        </TabsContent>
      </Tabs>
      {creating ? <ClassDialog onClose={() => setCreating(false)} /> : null}
    </div>
  );
}
