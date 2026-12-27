import test from 'node:test';
import assert from 'node:assert/strict';
import { SimplePdfBuilder } from '../../src/lib/pdf';

test('SimplePdfBuilder produces valid PDF bytes without filesystem access', async () => {
  const pdf = await SimplePdfBuilder.create({
    title: 'Kuitansi Uji — SPMB “2027/2028”',
    author: 'SPMB SMP IT Bustanul Ulum',
  });

  pdf.header('SMP IT BUSTANUL ULUM', 'KUITANSI PEMBAYARAN UJI');
  pdf.sectionTitle('Ringkasan');
  pdf.keyValue('Nama calon siswa', 'Ahmad Fulan — Test … “Quote”');
  pdf.keyValue('Nominal', 'Rp 1.500.000');
  pdf.divider();
  pdf.line('Catatan panjang untuk menguji pembungkusan baris otomatis di dokumen A4.', {
    size: 9,
    muted: true,
    align: 'center',
  });

  const bytes = await pdf.save();
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.byteLength > 500, 'PDF output should be non-trivial');
  const header = new TextDecoder().decode(bytes.slice(0, 5));
  assert.equal(header, '%PDF-');
});
