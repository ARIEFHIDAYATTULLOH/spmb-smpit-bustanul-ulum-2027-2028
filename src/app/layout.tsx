import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SPMB | SMP IT Bustanul Ulum',
  description: 'Sistem Penerimaan Murid Baru SMP IT Bustanul Ulum.',
  applicationName: 'SPMB SMP IT Bustanul Ulum',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
