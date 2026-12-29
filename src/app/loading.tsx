import { GraduationCap } from 'lucide-react';
import { ShimmerBlock } from '@/components/loading-skeleton';

export default function GlobalLoading() {
  return (
    <main className="min-h-[70vh] bg-[#fafbf8] px-5 py-16 lg:px-8">
      <div role="status" aria-live="polite" className="mx-auto flex max-w-xl flex-col items-center text-center spmb-fade-in">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span
            aria-hidden="true"
            className="spmb-pulse-ring absolute inset-0 rounded-2xl border-2 border-[#c8a85b]"
          />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[#073d32] text-[#d8bf7d] shadow-md">
            <GraduationCap size={28} />
          </span>
        </div>

        <p className="mt-5 text-xs font-bold uppercase tracking-[.22em] text-[#a1843e]">
          SPMB SMP IT BUSTANUL ULUM
        </p>
        <p className="mt-2 text-sm font-medium text-[#52635a]">
          Memuat halaman, mohon tunggu sebentar…
        </p>

        <div className="mt-5 w-56">
          <div className="spmb-progress-track h-1.5 w-full rounded-full" />
        </div>

        <div className="mt-10 grid w-full max-w-lg gap-3 sm:grid-cols-2">
          <ShimmerBlock className="h-20 w-full rounded-2xl" />
          <ShimmerBlock className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
