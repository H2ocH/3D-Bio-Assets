import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'LuminaBio — Cinematic 3D Bio-Assets',
  description:
    'Upload a PDB, pick a cinematic style, export in a click. 100% client-side rendering — your data never leaves your browser.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
