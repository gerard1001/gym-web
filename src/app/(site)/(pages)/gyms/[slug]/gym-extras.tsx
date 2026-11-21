import { CalendarDays, Globe, MessageCircle, Pin, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { AMENITY_ICONS } from '@/components/gym-page/amenity-icon';
import { RichText } from '@/components/rich-text/rich-text';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDayShort, formatTime } from '@/lib/format';
import {
  GYM_SOCIAL_NETWORKS,
  type PublicGymDetail,
  type PublicGymPost,
  type PublicGymPostCard,
  dateInTimezone,
} from '@/shared';

import { EventCard } from './event-card';
import { ReportPost } from './report-post';

const TZ = 'Africa/Kigali';

/** Amenities as icon chips, then activity tags. */
export function Amenities({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  const ta = useTranslations('gymPage.amenities');
  if (!g.amenities.length && !g.activities.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('facilities')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {g.amenities.length ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {g.amenities.map((a) => {
              const Icon = AMENITY_ICONS[a];
              return (
                <li key={a} className="flex items-center gap-2 text-body">
                  <Icon className="size-4 shrink-0 text-[var(--gym-accent)]" aria-hidden />
                  {ta(a)}
                </li>
              );
            })}
          </ul>
        ) : null}
        {g.activities.length ? (
          <ul className="flex flex-wrap gap-2">
            {g.activities.map((a) => (
              <li key={a} className="rounded-full bg-muted px-3 py-1 text-caption font-semibold">
                {a}
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Photos: a scrolling row on phones, a grid on larger screens. */
export function Gallery({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  if (!g.gallery.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-h3">{t('photos')}</h2>
      <ul className="-mx-4 scroll-subtle flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
        {g.gallery.map((p, i) => (
          <li key={p.url} className="w-64 shrink-0 snap-start sm:w-auto">
            <figure className="space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
              <img
                src={p.url}
                alt={p.caption ?? t('photoAlt', { name: g.name, n: i + 1 })}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
              {p.caption ? (
                <figcaption className="text-caption text-muted-foreground">{p.caption}</figcaption>
              ) : null}
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The next 7 days of classes, by day, with places left. */
export function Timetable({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  if (!g.timetable.length) return null;
  const byDay = new Map<string, PublicGymDetail['timetable']>();
  for (const s of g.timetable) {
    const day = dateInTimezone(new Date(s.startsAt), TZ);
    byDay.set(day, [...(byDay.get(day) ?? []), s]);
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="size-4 text-muted-foreground" /> {t('classes')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {[...byDay].map(([day, sessions]) => (
          <div key={day} className="space-y-1.5">
            <p className="overline text-muted-foreground">{formatDayShort(day)}</p>
            <ul className="space-y-1.5">
              {sessions.map((s) => (
                <li key={`${s.className}-${s.startsAt}`} className="flex items-center gap-3 text-body">
                  <span
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ background: s.color ?? 'var(--gym-accent)' }}
                    aria-hidden
                  />
                  <span className="w-12 shrink-0 font-semibold tabular-nums">
                    {formatTime(s.startsAt, TZ)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.className}</span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {[s.trainerName, s.branchName].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    {s.spotsLeft === null
                      ? t('openClass')
                      : s.spotsLeft === 0
                        ? t('full')
                        : t('spotsLeft', { count: s.spotsLeft })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Trainers the gym chose to show. */
export function Team({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  if (!g.trainers.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-h3">
        <Users className="size-5 text-muted-foreground" /> {t('team')}
      </h2>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {g.trainers.map((tr) => (
          <li key={tr.name} className="flex gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
            {tr.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
              <img src={tr.photoUrl} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-muted text-title font-bold">
                {tr.name.slice(0, 1)}
              </span>
            )}
            <div className="min-w-0 space-y-1">
              <p className="font-semibold">{tr.name}</p>
              {tr.jobTitle ? <p className="text-caption text-muted-foreground">{tr.jobTitle}</p> : null}
              {tr.bio ? <p className="text-caption whitespace-pre-line">{tr.bio}</p> : null}
              {tr.specialties.length ? (
                <ul className="flex flex-wrap gap-1 pt-1">
                  {tr.specialties.map((s) => (
                    <li key={s} className="rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-semibold">
                      {s}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A post in a list: cover photo, title, date and the first lines; the whole card opens the post. */
export function PostTeaser({ post: p, slug }: { post: PublicGymPostCard; slug: string }) {
  const t = useTranslations('site.gym');
  const cover = p.cover;
  return (
    <Link
      href={`/gyms/${slug}/posts/${p.id}`}
      className="group flex gap-4 rounded-2xl bg-card p-3 ring-1 ring-foreground/8 transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className="min-w-0 flex-1 space-y-1 py-1 pl-1">
        <h3 className="flex items-start gap-1.5 text-title group-hover:underline">
          {p.pinned ? (
            <Pin className="mt-1 size-4 shrink-0 text-[var(--gym-accent)]" aria-label={t('pinned')} />
          ) : null}
          <span className="line-clamp-2">{p.title}</span>
        </h3>
        {p.publishAt ? (
          <p className="text-caption text-muted-foreground">
            {formatDayShort(dateInTimezone(new Date(p.publishAt), TZ))}
          </p>
        ) : null}
        <p className="line-clamp-2 text-body text-muted-foreground">{p.excerpt}</p>
        <p className="text-caption font-semibold text-link">{t('readMore')}</p>
      </div>
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
        <img
          src={cover.url}
          alt=""
          loading="lazy"
          className="aspect-[4/3] w-28 shrink-0 self-center rounded-xl object-cover sm:w-40"
        />
      ) : null}
    </Link>
  );
}

/** The whole post (its own page): cover, title, date, the article (rich text), more photos. */
export function PostArticle({ post: p, slug }: { post: PublicGymPost; slug: string }) {
  const t = useTranslations('site.gym');
  const { cover, images: photos } = p;
  return (
    <article className="space-y-5">
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
        <img src={cover.url} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover" />
      ) : null}
      <header className="space-y-1">
        <h1 className="flex items-start gap-2 text-h1 text-balance">
          {p.pinned ? (
            <Pin className="mt-2 size-5 shrink-0 text-[var(--gym-accent)]" aria-label={t('pinned')} />
          ) : null}
          {p.title}
        </h1>
        {p.publishAt ? (
          <p className="text-body text-muted-foreground">
            {formatDayShort(dateInTimezone(new Date(p.publishAt), TZ))}
          </p>
        ) : null}
      </header>
      <RichText html={p.content} />
      {photos.length ? (
        <div className="grid grid-cols-2 gap-2">
          {photos.map((img) => (
            // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
            <img
              key={img.name}
              src={img.url}
              alt=""
              loading="lazy"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          ))}
        </div>
      ) : null}
      <ReportPost slug={slug} postId={p.id} />
    </article>
  );
}

/** Latest posts, with a link to all of them. */
export function Posts({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  if (!g.posts.length) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-h3">{t('news')}</h2>
        {g.postsTotal > g.posts.length ? (
          <Link
            href={`/gyms/${g.slug}/posts`}
            className="text-caption font-semibold text-link hover:underline"
          >
            {t('allPosts', { count: g.postsTotal })}
          </Link>
        ) : null}
      </div>
      <div className="space-y-3">
        {g.posts.map((p) => (
          <PostTeaser key={p.id} post={p} slug={g.slug} />
        ))}
      </div>
    </section>
  );
}

/** Social links and WhatsApp, as small buttons (for the contact card). */
export function SocialLinks({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('gymPage.networks');
  const s = g.socialLinks;
  const links = GYM_SOCIAL_NETWORKS.filter((n) => s[n]);
  if (!links.length && !s.whatsapp) return null;
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {s.whatsapp ? (
        <a
          href={`https://wa.me/${s.whatsapp.replace(/\D/g, '')}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-success-soft px-3 text-caption font-semibold text-success-soft-foreground"
        >
          <MessageCircle className="size-3.5" /> WhatsApp
        </a>
      ) : null}
      {links.map((n) => (
        <a
          key={n}
          href={s[n]!}
          target="_blank"
          rel="noreferrer nofollow"
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-caption font-semibold hover:bg-accent"
        >
          <Globe className="size-3.5" /> {t(n)}
        </a>
      ))}
    </div>
  );
}

/** The next 3 events, with a link to all of them. */
export function Events({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  if (!g.events?.length) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-h3">{t('events')}</h2>
        <Link
          href={`/gyms/${g.slug}/events`}
          className="text-caption font-semibold text-link hover:underline"
        >
          {t('allEvents')}
        </Link>
      </div>
      <div className="space-y-3">
        {g.events.map((e) => (
          <EventCard key={e.id} event={e} slug={g.slug} currency={g.currency} />
        ))}
      </div>
    </section>
  );
}
