/**
 * The public website: directory, gym pages, contact. No session needed. The top bar and footer
 * come from (home) / (pages); the full map (full) fills the screen and has no footer.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-background">{children}</div>;
}
