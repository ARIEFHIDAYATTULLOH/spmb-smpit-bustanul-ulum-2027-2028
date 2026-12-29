import {
  KpiSkeletonGrid,
  LoadingBar,
  ShimmerBlock,
  TableSkeleton,
} from '@/components/loading-skeleton';

export default function AdminLoading() {
  return (
    <main className="min-h-screen bg-[#f3f6f1] px-5 py-8 spmb-fade-in">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e1e7de] bg-white p-5">
          <div className="space-y-2">
            <ShimmerBlock className="h-3 w-32 rounded-md" />
            <ShimmerBlock className="h-6 w-56 rounded-lg" />
          </div>
          <div className="w-44">
            <LoadingBar label="Menyiapkan data…" />
          </div>
        </div>

        <KpiSkeletonGrid count={4} />
        <TableSkeleton rows={6} columns={5} />
      </div>
    </main>
  );
}
