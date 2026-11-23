import type { Metadata } from 'next';
import { CloudOff, Info, Plus, TriangleAlert, Users } from 'lucide-react';
import { Suspense } from 'react';

import {
  ArchivedBadge,
  ComingSoonBadge,
  MembershipStatusBadge,
  PaymentStatusBadge,
} from '@/components/status-badge';
import { Money } from '@/components/money';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { MemberSummaryCard, PlanCard, PriceBreakdownCard, StatCards } from '../_components/cards-demo';
import {
  IconButtonsDemo,
  LoadingButtonDemo,
  OverlaysDemo,
  RevenueChart,
  ToastDemo,
} from '../_components/interactive-demos';
import { BranchFormDemo } from '../_components/branch-form';
import { GalleryDemo } from '../_components/gallery-demo';
import { MemberForm } from '../_components/member-form';
import { MembersTable } from '../_components/members-table';
import { Group, PageIntro, Section, Toc } from '../_components/section';

export const metadata: Metadata = { title: 'Components' };

export default function ComponentsPage() {
  return (
    <>
      <PageIntro title="Components">
        The building blocks of the gym app, filled with dummy data. Everything here is a real component from{' '}
        <code className="text-body font-semibold">src/components</code>, not a mock-up.
      </PageIntro>
      <Toc
        items={[
          { id: 'buttons', label: 'Buttons' },
          { id: 'badges', label: 'Status badges' },
          { id: 'cards', label: 'Cards' },
          { id: 'table', label: 'Table' },
          { id: 'forms', label: 'Forms' },
          { id: 'location', label: 'Location picker' },
          { id: 'gallery', label: 'Gym photos' },
          { id: 'feedback', label: 'Feedback' },
          { id: 'overlays', label: 'Overlays' },
          { id: 'data', label: 'Charts & tabs' },
        ]}
      />

      <Section
        id="buttons"
        title="Buttons"
        description="One primary action per screen. Pop is for the bright, inviting action (“Add member”); destructive actions are soft red and always confirmed."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <Group label="Variants">
            <div className="flex flex-wrap gap-2">
              <Button variant="pop">
                <Plus data-icon="inline-start" /> Add member
              </Button>
              <Button>Record payment</Button>
              <Button variant="outline">Export</Button>
              <Button variant="secondary">Send WhatsApp</Button>
              <Button variant="ghost">Cancel</Button>
              <Button variant="destructive">Archive member</Button>
              <Button variant="link">View history</Button>
            </div>
          </Group>
          <Group label="Sizes">
            <div className="flex flex-wrap items-center gap-2">
              <Button size="xs">Extra small</Button>
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="lg">Large</Button>
            </div>
          </Group>
          <Group label="States">
            <div className="flex flex-wrap items-center gap-2">
              <LoadingButtonDemo />
              <Button disabled>Disabled</Button>
              <Button variant="pop" disabled>
                Disabled pop
              </Button>
            </div>
          </Group>
          <Group label="Icon buttons (with tooltips)">
            <IconButtonsDemo />
          </Group>
        </div>
      </Section>

      <Section
        id="badges"
        title="Status badges"
        description="Built from the shared enums the backend uses, so labels never drift. Colour, icon and word together: readable in sunlight, for colour-blind staff and in print."
      >
        <div className="grid gap-8 lg:grid-cols-3">
          <Group label="Membership">
            <div className="flex flex-wrap gap-2">
              <MembershipStatusBadge status="ACTIVE" />
              <MembershipStatusBadge status="EXPIRING_SOON" detail="3 days" />
              <MembershipStatusBadge status="EXPIRED" detail="6d ago" />
              <MembershipStatusBadge status="UPCOMING" detail="1 Dec" />
              <MembershipStatusBadge status="SUSPENDED" />
              <MembershipStatusBadge status="NONE" />
            </div>
          </Group>
          <Group label="Payment">
            <div className="flex flex-wrap gap-2">
              <PaymentStatusBadge status="PAID" />
              <PaymentStatusBadge status="PARTIAL" detail={<Money amount={15_000} />} />
              <PaymentStatusBadge status="UNPAID" detail={<Money amount={30_000} />} />
              <PaymentStatusBadge status="OVERPAID" />
              <PaymentStatusBadge status="FREE" />
            </div>
          </Group>
          <Group label="Other">
            <div className="flex flex-wrap items-center gap-2">
              <ComingSoonBadge />
              <ArchivedBadge />
              <Badge variant="pop">Most popular</Badge>
              <Badge variant="outline">MVP</Badge>
              <Badge>Owner</Badge>
              <Badge variant="secondary">Receptionist</Badge>
            </div>
          </Group>
        </div>
      </Section>

      <Section
        id="cards"
        title="Cards"
        description="Dashboard stats, the plan card for brand moments, member and price summaries."
      >
        <div className="space-y-4">
          <StatCards />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <PlanCard />
            <MemberSummaryCard />
            <PriceBreakdownCard />
          </div>
        </div>
      </Section>

      <Section
        id="table"
        title="Members table"
        description="Search, filter, sort and page; all kept in the URL (try it, then refresh). Becomes a card list on phones. Data comes from a fake API with latency, through TanStack Query."
      >
        {/* reads the URL search params, so it renders on the client inside a Suspense boundary */}
        <Suspense fallback={<Skeleton className="h-[640px] w-full rounded-2xl" />}>
          <MembersTable />
        </Suspense>
      </Section>

      <Section
        id="forms"
        title="Forms"
        description="react-hook-form + Zod. Errors appear under the field, in words that say what to do. Phone numbers are typed nationally and stored as +250…"
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <MemberForm />
          <Card size="sm" className="h-fit">
            <CardHeader>
              <CardTitle>Try it</CardTitle>
              <CardDescription>
                Submit empty to see validation. Tick the demo box to see a server error.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Section>

      <Section
        id="location"
        title="Location picker"
        description="Every form with latitude/longitude (gym profile, branches) uses this instead of number inputs. Search an address, use your location, tap the map or drag the pin. Map: MapLibre + OpenFreeMap tiles; search: Photon (OpenStreetMap)."
      >
        <BranchFormDemo />
      </Section>

      <Section
        id="gallery"
        title="Gym photos"
        description="The top of a gym's page: a mosaic on larger screens, a strip to swipe on phones. The cover is often a promo banner, so it is shown whole on a blurred copy of itself. Every photo opens a full-screen viewer (swipe, arrow keys, thumbnails). Below: the Photos tab."
      >
        <GalleryDemo />
      </Section>

      <Section
        id="feedback"
        title="Feedback"
        description="Toasts for things that just happened; alerts for things on screen that need attention."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <Group label="Toasts">
            <ToastDemo />
          </Group>
          <Group label="Alerts">
            <div className="space-y-3">
              <Alert variant="warning">
                <TriangleAlert />
                <AlertTitle>Possible duplicate</AlertTitle>
                <AlertDescription>
                  +250 788 412 903 already belongs to Eric Niyonzima. Shared family phone? You can continue.
                </AlertDescription>
              </Alert>
              <Alert variant="neutral">
                <CloudOff />
                <AlertTitle>You’re offline</AlertTitle>
                <AlertDescription>Your form is saved on this device and will sync.</AlertDescription>
              </Alert>
              <Alert variant="info">
                <Info />
                <AlertTitle>Attendance is coming soon</AlertTitle>
                <AlertDescription>Check-ins will appear here once QR scanning is released.</AlertDescription>
              </Alert>
            </div>
          </Group>
          <Group label="Loading">
            <div className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-caption">
                  <span className="font-semibold">Importing members</span>
                  <span className="text-muted-foreground tabular-nums">164 / 250</span>
                </div>
                <Progress value={66} />
              </div>
              <p className="flex items-center gap-2 text-caption text-muted-foreground">
                <Spinner /> Syncing payments…
              </p>
            </div>
          </Group>
          <Group label="Empty state">
            <Empty className="rounded-2xl border border-dashed bg-card">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Users />
                </EmptyMedia>
                <EmptyTitle>No members yet</EmptyTitle>
                <EmptyDescription>Add your first member, or import a list from Excel.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent className="flex-row justify-center gap-2">
                <Button variant="pop">
                  <Plus data-icon="inline-start" /> Add member
                </Button>
                <Button variant="outline">Import</Button>
              </EmptyContent>
            </Empty>
          </Group>
        </div>
      </Section>

      <Section
        id="overlays"
        title="Overlays"
        description="Dialogs turn into bottom sheets on phones (resize the window to see). Press ⌘K or Ctrl+K anywhere on this page to find a member."
      >
        <OverlaysDemo />
      </Section>

      <Section
        id="data"
        title="Charts & tabs"
        description="Chart colours come from the palette tokens, so they follow the palette and dark mode."
      >
        <Card>
          <Tabs defaultValue="revenue">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Revenue</CardTitle>
                <CardDescription>Last 6 months · RWF</CardDescription>
              </div>
              <TabsList>
                <TabsTrigger value="revenue">Revenue</TabsTrigger>
                <TabsTrigger value="summary">Summary</TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent className="pt-4">
              <TabsContent value="revenue">
                <RevenueChart />
              </TabsContent>
              <TabsContent value="summary">
                <dl className="grid gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Total collected', value: 26_380_000 },
                    { label: 'From renewals', value: 16_340_000 },
                    { label: 'From new members', value: 10_020_000 },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl bg-muted p-4">
                      <dt className="text-caption text-muted-foreground">{s.label}</dt>
                      <dd>
                        <Money amount={s.value} className="text-h3" />
                      </dd>
                    </div>
                  ))}
                </dl>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </Section>
    </>
  );
}
