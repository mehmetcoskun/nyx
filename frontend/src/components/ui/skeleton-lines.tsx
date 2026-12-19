import { Skeleton } from './skeleton';

const SIZES = { short: 3, medium: 5, long: 12 };

export function SkeletonLines({ size = 'medium' }: { size?: keyof typeof SIZES }) {
  return (
    <div className="flex flex-col gap-3 p-3.5" aria-busy="true">
      {Array.from({ length: SIZES[size] }, (_, index) => (
        <Skeleton key={index} className="h-4 w-full" />
      ))}
    </div>
  );
}
