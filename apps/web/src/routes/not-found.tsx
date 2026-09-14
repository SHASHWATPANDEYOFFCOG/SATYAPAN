import { Link } from '@tanstack/react-router';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/ui/states';

export function NotFoundRoute(): JSX.Element {
  return (
    <div className="py-16">
      <EmptyState
        icon={<Compass className="h-6 w-6" />}
        title="That page does not exist"
        description="The link may be stale, or the tender may have been sealed. Your tender list is the fastest way back."
        action={
          <Link
            to="/tenders"
            className="rounded-sm bg-accent px-4 py-2 text-small text-accent-fg hover:bg-accent-hover"
          >
            Go to tenders
          </Link>
        }
      />
    </div>
  );
}
