import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
const allowed = ['SUPER_ADMIN', 'ADMIN', 'PANITIA'];
const components = ['SPP', 'BUILDING', 'PANGKAL'] as const;

function parseDateRange(request: NextRequest) {
  const fromRaw = request.nextUrl.searchParams.get('from');
  const toRaw = request.nextUrl.searchParams.get('to');
  const now = new Date();
  const localToday = new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const fromText = fromRaw || `${localToday.slice(0, 4)}-01-01`;
  const toText = toRaw || localToday;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromText) || !/^\d{4}-\d{2}-\d{2}$/.test(toText)) return null;
  const from = new Date(`${fromText}T00:00:00.000+07:00`);
  const to = new Date(`${toText}T23:59:59.999+07:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to || to.getTime() - from.getTime() > 366 * 3 * 86400000) return null;
  return { from, to, fromText, toText };
}

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REPORTS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowed.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses arus kas.' }, { status: 403 });
  const range = parseDateRange(request);
  if (!range) return NextResponse.json({ error: 'Rentang tanggal tidak valid atau melebihi tiga tahun.' }, { status: 400 });

  const [entries, pendingPayments, rejectedPayments, legacyVerified] = await Promise.all([
    prisma.financeLedgerEntry.findMany({
      where: { createdAt: { gte: range.from, lte: range.to } },
      select: { id: true, paymentId: true, component: true, amount: true, eventType: true, reference: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.paymentTransaction.findMany({
      where: { status: 'PENDING_VERIFICATION', paidAt: { gte: range.from, lte: range.to } },
      select: { id: true, component: true, amount: true, paidAt: true },
    }),
    prisma.paymentTransaction.findMany({
      where: { status: 'REJECTED', paidAt: { gte: range.from, lte: range.to } },
      select: { id: true, component: true, amount: true, paidAt: true },
    }),
    prisma.paymentTransaction.count({
      where: { status: 'VERIFIED', verifiedAt: { gte: range.from, lte: range.to }, ledgerEntries: { none: { eventType: 'PAYMENT_VERIFIED' } } },
    }),
  ]);

  const sum = (rows: typeof entries) => rows.reduce((total, row) => total + Number(row.amount), 0);
  const positive = entries.filter((row) => Number(row.amount) > 0);
  const reversals = entries.filter((row) => Number(row.amount) < 0);
  const byComponent = Object.fromEntries(components.map((component) => {
    const selected = entries.filter((row) => row.component === component);
    return [component, {
      inflow: sum(selected.filter((row) => Number(row.amount) > 0)),
      reversals: Math.abs(sum(selected.filter((row) => Number(row.amount) < 0))),
      net: sum(selected),
      pending: pendingPayments.filter((row) => row.component === component).reduce((total, row) => total + Number(row.amount), 0),
    }];
  }));

  const daily = new Map<string, { inflow: number; reversals: number; net: number }>();
  const monthly = new Map<string, { inflow: number; reversals: number; net: number }>();
  for (const entry of entries) {
    const day = new Date(entry.createdAt.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const current = daily.get(day) || { inflow: 0, reversals: 0, net: 0 };
    const amount = Number(entry.amount);
    if (amount >= 0) current.inflow += amount;
    else current.reversals += Math.abs(amount);
    current.net += amount;
    daily.set(day, current);
    const month = day.slice(0, 7);
    const monthCurrent = monthly.get(month) || { inflow: 0, reversals: 0, net: 0 };
    if (amount >= 0) monthCurrent.inflow += amount;
    else monthCurrent.reversals += Math.abs(amount);
    monthCurrent.net += amount;
    monthly.set(month, monthCurrent);
  }

  return NextResponse.json({
    range: { from: range.fromText, to: range.toText, timezone: 'Asia/Jakarta' },
    totals: {
      inflow: sum(positive), reversals: Math.abs(sum(reversals)), net: sum(entries),
      pendingAmount: pendingPayments.reduce((total, row) => total + Number(row.amount), 0),
      pendingCount: pendingPayments.length,
      rejectedAmount: rejectedPayments.reduce((total, row) => total + Number(row.amount), 0),
      rejectedCount: rejectedPayments.length,
      ledgerEntries: entries.length,
      legacyVerifiedWithoutLedger: legacyVerified,
    },
    byComponent,
    trend: [...daily.entries()].map(([date, value]) => ({ date, ...value })),
    monthlyTrend: [...monthly.entries()].map(([month, value]) => ({ month, ...value })),
    recentEntries: entries.slice(-20).reverse().map((entry) => ({ id: entry.id, paymentId: entry.paymentId, component: entry.component, eventType: entry.eventType, amount: Number(entry.amount), reference: entry.reference, createdAt: entry.createdAt })),
    notes: ['Arus kas bersih dihitung dari ledger, bukan dari status pembayaran saja.', 'Pembayaran pending dan ditolak ditampilkan sebagai informasi, bukan pemasukan.', 'Pembayaran VERIFIED lama tanpa ledger ditandai untuk rekonsiliasi dan tidak otomatis di-backfill.'],
  });
}
