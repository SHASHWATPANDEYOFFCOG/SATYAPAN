import { Skeleton, SkeletonRows } from '@/components/ui/states';

/** Sized to the real content so nothing shifts when the data lands. */
export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-20 w-full max-w-xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[132px] w-full" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-12">
        <Skeleton className="h-[340px] w-full xl:col-span-8" />
        <Skeleton className="h-[340px] w-full xl:col-span-4" />
        <div className="xl:col-span-12">
          <SkeletonRows rows={4} />
        </div>
      </div>
    </div>
  );
}
