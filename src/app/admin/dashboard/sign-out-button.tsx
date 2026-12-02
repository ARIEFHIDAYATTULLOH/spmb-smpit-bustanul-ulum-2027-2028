'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export default function SignOutButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function signOut() {
    setLoading(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        throw new Error('Logout gagal.');
      }
      router.replace('/admin');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-xl border border-[#dce4dc] px-4 py-2.5 text-sm font-semibold text-[#34483f] hover:bg-[#f6f8f5] disabled:opacity-60"
    >
      <LogOut size={16} />
      {loading ? 'Keluar...' : 'Keluar'}
    </button>
  );
}
