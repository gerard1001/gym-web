import {
  ArrowLeft,
  Check,
  Clock,
  Dumbbell,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Tag,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { accentFor } from '@/lib/brand-color';
import { formatDate, formatMoney, formatPhone } from '@/lib/format';
import { type PublicGymDetail, type PublicPromotion, durationLabel } from '@/shared';

import { BranchesMap } from './branches-map';
import { Amenities, Events, Gallery, Posts, SocialLinks, Team, Timetable } from './gym-extras';

const directions = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

/** A listed gym's public page: who they are, where, when they're open, prices and offers. */
export function GymPage({ gym: g, promotions }: { gym: PublicGymDetail; promotions: PublicPromotion[] }) {
  const t = useTranslations('site.gym');
  const place = [g.address, g.sector, g.district, g.city].filter(Boolean).join(', ');
  const located = g.latitude !== null && g.longitude !== null;
  // their WhatsApp number if they gave one, else the gym phone (in Rwanda it's almost always on WhatsApp)
  const whatsapp = `https://wa.me/${(g.socialLinks.whatsapp ?? g.phone).replace(/\D/g, '')}?text=${encodeURIComponent(
    t('whatsappText', { gym: g.name }),
  )}`;
  const mapped = [
    ...(located
      ? [{ id: 'main', name: g.name, address: g.address, latitude: g.latitude!, longitude: g.longitude! }]
      : []),
    ...g.branches
      .filter((b) => b.latitude !== null && b.longitude !== null)
      .map((b) => ({
        id: b.id,
        name: b.name,
        address: b.address,
        latitude: b.latitude!,
        longitude: b.longitude!,
      })),
  ];

  return (
    <div
      className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6"
      // the gym's own colour when white text reads on it, else GymPin's tangerine
      style={{ '--gym-accent': accentFor(g.brandColor) } as React.CSSProperties}
    >
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/gyms">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>

      {g.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
        <img src={g.coverUrl} alt="" className="h-44 w-full rounded-2xl object-cover sm:h-64" />
      ) : null}

      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {g.logoUrl ? (
          <Image
            src={g.logoUrl}
            alt={t('logoAlt', { name: g.name })}
            width={96}
            height={96}
            priority
            className="size-24 rounded-2xl object-cover ring-1 ring-foreground/8"
          />
        ) : (
          <span className="grid size-24 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Dumbbell className="size-10" />
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-h1 text-balance">{g.name}</h1>
          {g.tagline ? <p className="text-title font-normal text-muted-foreground">{g.tagline}</p> : null}
          {place ? (
            <p className="flex items-center gap-1.5 text-body text-muted-foreground">
              <MapPin className="size-4 shrink-0" /> {place}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* writing first: easier than a call for most people, and it can wait for the desk */}
          <Button
            asChild
            className="bg-[var(--gym-accent)] text-white hover:bg-[var(--gym-accent)] hover:opacity-90"
          >
            <a href={whatsapp} target="_blank" rel="noreferrer">
              <MessageCircle data-icon="inline-start" /> {t('whatsapp')}
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`tel:${g.phone}`}>
              <Phone data-icon="inline-start" /> {t('call')}
            </a>
          </Button>
          {located ? (
            <Button asChild variant="outline">
              <a href={directions(g.latitude!, g.longitude!)} target="_blank" rel="noreferrer">
                <Navigation data-icon="inline-start" /> {t('directions')}
              </a>
            </Button>
          ) : null}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {g.description ? (
            <Card>
              <CardHeader>
                <CardTitle>{t('about')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-body whitespace-pre-line">{g.description}</p>
              </CardContent>
            </Card>
          ) : null}

          <Amenities gym={g} />
          <Gallery gym={g} />

          {promotions.length ? (
            <section className="space-y-3">
              <h2 className="text-h3">{t('offers')}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {promotions.map((p) => (
                  <li
                    key={p.name}
                    className="space-y-1.5 rounded-2xl bg-pop-100 p-4 text-pop-900 ring-1 ring-pop-300 dark:bg-pop-950 dark:text-pop-100 dark:ring-pop-800"
                  >
                    <p className="flex items-center gap-2 font-bold">
                      <Tag className="size-4" /> {p.offer} · {p.name}
                    </p>
                    {p.description ? <p className="text-body">{p.description}</p> : null}
                    <p className="text-caption opacity-80">
                      {[
                        p.plans.length ? t('offerOn', { plans: p.plans.join(', ') }) : null,
                        p.code ? t('offerCode', { code: p.code }) : null,
                        p.validUntil ? t('offerUntil', { date: formatDate(p.validUntil) }) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-3">
            <h2 className="text-h3">{t('plans')}</h2>
            {!g.showPrices ? (
              <p className="rounded-2xl bg-card p-4 text-body text-muted-foreground ring-1 ring-foreground/8">
                {t('pricesHidden')}
              </p>
            ) : !g.plans.length ? (
              <p className="text-body text-muted-foreground">{t('noPlans')}</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {g.plans.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-title">{p.name}</p>
                        <p className="text-caption text-muted-foreground">
                          {durationLabel(p.durationValue, p.durationUnit)}
                        </p>
                      </div>
                      <p className="text-h3 tabular-nums">{formatMoney(p.price, g.currency)}</p>
                    </div>
                    {p.description ? (
                      <p className="text-body text-muted-foreground">{p.description}</p>
                    ) : null}
                    {p.benefits.length ? (
                      <ul className="space-y-1 text-body">
                        {p.benefits.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <Check className="mt-0.5 size-4 shrink-0 text-success" /> {b}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {p.options.length > 1 ? (
                      <ul className="mt-auto divide-y overflow-hidden rounded-xl border text-caption">
                        {p.options.map((o) => (
                          <li key={o.id} className="flex items-center justify-between gap-2 px-3 py-2">
                            <span className="font-semibold">{o.label}</span>
                            <span className="flex items-center gap-2 tabular-nums">
                              {o.onSale ? (
                                <>
                                  <span className="text-muted-foreground line-through">
                                    {formatMoney(o.basePrice, g.currency)}
                                  </span>
                                  <Badge variant="warning">{t('sale')}</Badge>
                                </>
                              ) : null}
                              <span className="font-bold">{formatMoney(o.price, g.currency)}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {p.restrictions ? (
                      <p className="text-caption text-muted-foreground">{p.restrictions}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Events gym={g} />
          <Posts gym={g} />
          <Team gym={g} />
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('contact')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-body">
              <a href={`tel:${g.phone}`} className="flex items-center gap-2 hover:text-link">
                <Phone className="size-4 text-muted-foreground" /> {formatPhone(g.phone)}
              </a>
              <a href={`mailto:${g.email}`} className="flex items-center gap-2 break-all hover:text-link">
                <Mail className="size-4 shrink-0 text-muted-foreground" /> {g.email}
              </a>
              {g.openingHours ? (
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <p className="whitespace-pre-line">{g.openingHours}</p>
                </div>
              ) : null}
              <SocialLinks gym={g} />
            </CardContent>
          </Card>

          <Timetable gym={g} />

          {mapped.length ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  {g.branches.length > 1 ? t('branches', { count: g.branches.length }) : t('where')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <BranchesMap
                  places={mapped.map((m) => ({
                    id: m.id,
                    latitude: m.latitude,
                    longitude: m.longitude,
                    title: m.name,
                    subtitle: m.address,
                    href: directions(m.latitude, m.longitude),
                  }))}
                  label={t('where')}
                  linkLabel={t('directions')}
                />
                {g.branches.length > 1 ? (
                  <ul className="divide-y text-body">
                    {g.branches.map((b) => (
                      <li key={b.id} className="space-y-0.5 py-2">
                        <p className="font-semibold">{b.name}</p>
                        <p className="text-caption text-muted-foreground">
                          {[b.address, b.district].filter(Boolean).join(', ')}
                          {b.phone ? ` · ${formatPhone(b.phone)}` : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
