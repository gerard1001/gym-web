import { TriangleAlert } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

/**
 * "You need X before you can do this": amber, with an icon, a short title, the explanation and
 * (usually) a button that goes and fixes it. Use it instead of a grey hint line, which is easy
 * to miss when a form can't be submitted.
 */
export function PrerequisiteAlert({
  title,
  children,
  action,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  /** A button or link that resolves it, e.g. "Create a billing account". */
  action?: React.ReactNode;
}) {
  return (
    <Alert variant="warning">
      <TriangleAlert />
      <AlertTitle>{title}</AlertTitle>
      {children || action ? (
        <AlertDescription>
          {children}
          {/* under the text, not top-right: dialogs are narrow */}
          {action ? <div className="mt-2 flex flex-wrap gap-2">{action}</div> : null}
        </AlertDescription>
      ) : null}
    </Alert>
  );
}
