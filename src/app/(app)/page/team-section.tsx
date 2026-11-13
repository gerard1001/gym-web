'use client';

import { Camera, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { TagInput } from '@/components/tag-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useGymPageMutations } from '@/features/gym-page/queries';
import { errorMessage } from '@/lib/api/errors';
import type { GymPageEditor } from '@/shared';

type Trainer = GymPageEditor['trainers'][number];

/** Who appears on the gym page: a switch per staff member, then their photo, bio and specialties. */
export function TeamSection({ editor }: { editor: GymPageEditor }) {
  const t = useTranslations('gymPage.team');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {editor.trainers.map((s) => (
            <TrainerRow key={s.staffId} trainer={s} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function TrainerRow({ trainer: s }: { trainer: Trainer }) {
  const t = useTranslations('gymPage.team');
  const tr = useTranslations('roles');
  const m = useGymPageMutations();
  const photo = useRef<HTMLInputElement>(null);
  const [bio, setBio] = useState(s.publicBio ?? '');
  const [specialties, setSpecialties] = useState(s.specialties);
  const dirty = bio.trim() !== (s.publicBio ?? '') || specialties.join('|') !== s.specialties.join('|');
  const onError = (e: unknown) => toast.error(errorMessage(e));

  return (
    <li className="space-y-3 py-4">
      <div className="flex items-center gap-3">
        <MemberAvatar name={s.name} photoUrl={s.photoUrl} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{s.name}</p>
          <p className="text-caption text-muted-foreground">{s.jobTitle ?? tr(s.role)}</p>
        </div>
        <label className="flex items-center gap-2 text-caption font-semibold">
          <Switch
            checked={s.showOnPage}
            disabled={m.updateTrainer.isPending}
            onCheckedChange={(showOnPage) =>
              m.updateTrainer.mutate({ staffId: s.staffId, body: { showOnPage } }, { onError })
            }
          />
          {t('show')}
        </label>
      </div>
      {s.showOnPage ? (
        <div className="space-y-3 pl-15">
          <div className="flex flex-wrap gap-2">
            <input
              ref={photo}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) m.trainerPhoto.mutate({ staffId: s.staffId, file }, { onError });
                e.target.value = '';
              }}
            />
            <Button
              size="sm"
              variant="outline"
              loading={m.trainerPhoto.isPending && m.trainerPhoto.variables?.staffId === s.staffId}
              onClick={() => photo.current?.click()}
            >
              <Camera data-icon="inline-start" /> {s.photoUrl ? t('changePhoto') : t('addPhoto')}
            </Button>
            {s.photoUrl ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => m.removeTrainerPhoto.mutate(s.staffId, { onError })}
              >
                <Trash2 data-icon="inline-start" /> {t('removePhoto')}
              </Button>
            ) : null}
          </div>
          <Field>
            <FieldLabel htmlFor={`bio-${s.staffId}`}>{t('bio')}</FieldLabel>
            <Textarea
              id={`bio-${s.staffId}`}
              rows={2}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t('bioPlaceholder')}
            />
          </Field>
          <Field>
            <FieldLabel>{t('specialties')}</FieldLabel>
            <TagInput
              value={specialties}
              onChange={setSpecialties}
              max={8}
              placeholder={t('specialtiesPlaceholder')}
              removeLabel={(tag) => t('removeTag', { tag })}
            />
          </Field>
          {dirty ? (
            <Button
              size="sm"
              loading={m.updateTrainer.isPending}
              onClick={() =>
                m.updateTrainer.mutate(
                  { staffId: s.staffId, body: { publicBio: bio.trim() || null, specialties } },
                  { onSuccess: () => toast.success(t('saved', { name: s.name })), onError },
                )
              }
            >
              {t('save')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
