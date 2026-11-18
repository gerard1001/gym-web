import { cn } from '@/lib/utils';

/**
 * Shows rich text from the API. The backend stores it cleaned with an allowlist (paragraphs,
 * headings, bold/italic/underline, lists, quotes, http/mailto/tel links), so it's safe as HTML.
 */
export function RichText({ html, className }: { html: string; className?: string }) {
  return <div className={cn('rich-text', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
