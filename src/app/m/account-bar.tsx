'use client';

import { ChevronDown, Languages, LogOut, MonitorSmartphone, Smartphone, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useMemberAuth, useMemberDevices, useMemberMe } from '@/features/member-auth/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '@/shared';

/** Signed-in member: which gym (if several), signed-in devices, sign out. */
export function AccountBar() {
  const t = useTranslations('memberLogin.account');
  const router = useRouter();
  const { data: me } = useMemberMe();
  const auth = useMemberAuth();
  const [devicesOpen, setDevicesOpen] = useState(false);
  if (!me) return null;
  const current = me.memberships.find((m) => m.memberId === me.selectedMemberId);

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 text-caption">
      <span className="truncate text-muted-foreground">{t('signedIn', { phone: me.phone })}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="shrink-0">
            {me.memberships.length > 1 ? (current?.gym.name ?? t('account')) : t('account')}
            <ChevronDown data-icon="inline-end" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          {me.memberships.length > 1 ? (
            <>
              <DropdownMenuLabel>{t('switchGym')}</DropdownMenuLabel>
              {me.memberships.map((m) => (
                <DropdownMenuItem
                  key={m.memberId}
                  disabled={m.memberId === me.selectedMemberId}
                  onSelect={() =>
                    auth.select.mutate(m.memberId, { onError: (e) => toast.error(errorMessage(e)) })
                  }
                >
                  {m.gym.name}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Languages />
              <span className="min-w-0 flex-1 truncate">
                {t('language')}
                {me.language ? (
                  <span className="text-muted-foreground"> · {LANGUAGE_NAMES[me.language]}</span>
                ) : null}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuLabel>{t('languageHint')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={me.language ?? ''}
                onValueChange={(v) =>
                  auth.setLanguage.mutate(v as Language, {
                    onSuccess: () =>
                      toast.success(t('languageSaved', { language: LANGUAGE_NAMES[v as Language] })),
                    onError: (e) => toast.error(errorMessage(e)),
                  })
                }
              >
                {LANGUAGES.map((l) => (
                  <DropdownMenuRadioItem key={l} value={l} lang={l}>
                    {LANGUAGE_NAMES[l]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => setDevicesOpen(true)}>
            <MonitorSmartphone /> {t('devices')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              auth.logout.mutate(undefined, {
                onSuccess: () => router.replace('/m/login'),
                onError: (e) => toast.error(errorMessage(e)),
              })
            }
          >
            <LogOut /> {t('logout')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {devicesOpen ? <DevicesDialog onClose={() => setDevicesOpen(false)} /> : null}
    </div>
  );
}

function DevicesDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations('memberLogin.account');
  const { data: devices } = useMemberDevices(true);
  const auth = useMemberAuth();
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('devices')}
      description={t('devicesBody')}
    >
      <ul className="divide-y">
        {(devices ?? []).map((d) => (
          <li key={d.id} className="flex items-center gap-3 py-2.5">
            <Smartphone className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">
                {d.deviceName ?? t(`platforms.${d.platform ?? 'web'}`)}
                {d.current ? (
                  <span className="font-normal text-muted-foreground"> · {t('thisDevice')}</span>
                ) : null}
              </span>
              <span className="block text-caption text-muted-foreground">
                {t('lastUsed', { when: formatDateTime(d.lastUsedAt) })}
              </span>
            </span>
            {!d.current ? (
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t('signOutDevice')}
                loading={auth.signOutDevice.isPending && auth.signOutDevice.variables === d.id}
                onClick={() =>
                  auth.signOutDevice.mutate(d.id, { onError: (e) => toast.error(errorMessage(e)) })
                }
              >
                <X />
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </ResponsiveDialog>
  );
}
