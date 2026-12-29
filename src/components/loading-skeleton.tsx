import { LoaderCircle } from 'lucide-react';

export function ShimmerBlock({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`spmb-shimmer rounded-xl ${className}`} />;
}

export function LoadingBar({ label = 'Memuat data…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-2">
      <div className="spmb-progress-track h-1.5 w-full rounded-full" />
      <p className="inline-flex items-center gap-2 text-xs font-medium text-[#52635a]">
        <LoaderCircle size={14} className="animate-spin text-[#0b5946]" />
        <span>{label}</span>
      </p>
    </div>
  );
}

export function KpiSkeletonGrid({ count = 4 }: { count?: number }) {
  const cols = count === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4';
  return (
    <div aria-hidden="true" className={`grid gap-3 ${cols}`}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-[#e1e7de] bg-white p-4 sm:p-5"
        >
          <ShimmerBlock className="h-3 w-24 rounded-md" />
          <ShimmerBlock className="mt-3 h-7 w-28 rounded-lg" />
          <ShimmerBlock className="mt-2.5 h-2.5 w-20 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function CardListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="space-y-2.5">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e7ece4] bg-white p-4"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <ShimmerBlock className="h-5 w-28 rounded-full" />
              <ShimmerBlock className="h-4 w-16 rounded-md" />
            </div>
            <ShimmerBlock className="h-3 w-3/5 max-w-sm rounded-md" />
            <ShimmerBlock className="h-2.5 w-32 rounded-md" />
          </div>
          <div className="flex gap-2">
            <ShimmerBlock className="h-8 w-20 rounded-lg" />
            <ShimmerBlock className="h-8 w-20 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-[#e1e7de] bg-white p-5"
    >
      <div className="flex items-center justify-between gap-3 pb-4">
        <ShimmerBlock className="h-5 w-40 rounded-lg" />
        <ShimmerBlock className="h-8 w-24 rounded-lg" />
      </div>
      <div className="space-y-3 border-t border-[#edf0eb] pt-4">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, colIdx) => (
              <ShimmerBlock
                key={colIdx}
                className={`h-4 rounded-md ${colIdx === 0 ? 'w-4/5' : 'w-3/4'}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkflowGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-xl border border-[#e8ede6] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <ShimmerBlock className="h-4 w-28 rounded-md" />
            <ShimmerBlock className="h-6 w-12 rounded-md" />
          </div>
          <ShimmerBlock className="mt-3 h-3 w-40 rounded-md" />
        </div>
      ))}
    </div>
  );
}
