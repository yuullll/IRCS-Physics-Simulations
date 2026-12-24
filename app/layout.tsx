import type {Metadata} from 'next';
import localFont from 'next/font/local';
import { getMetadataIconsForCourse } from '@/lib/routes';
import './globals.css'; // Global styles

const plusJakartaSans = localFont({
  src: './fonts/PlusJakartaSans-Variable-Latin.woff2',
  weight: '400 800',
  style: 'normal',
  variable: '--font-jakarta',
  display: 'swap',
});

// Editorial display serif (self-hosted; never switch back to next/font/google — it breaks CI builds)
const newsreader = localFont({
  src: './fonts/Newsreader-Variable-Latin.woff2',
  weight: '200 800',
  style: 'normal',
  variable: '--font-newsreader',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});

const jetBrainsMono = localFont({
  src: './fonts/JetBrainsMono-Variable-Latin.woff2',
  weight: '400 600',
  style: 'normal',
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AP Physics C 3D Simulation Platform',
  description: 'Calculus-based interactive 3D physics simulation platform for AP Physics C Electricity & Magnetism and Mechanics, featuring 3D Electric Field & Potential sandboxes, Lorentz force trajectory integration, and an interactive Circuit Workbench with an MNA solver.',
  icons: getMetadataIconsForCourse('mechanics'),
  openGraph: {
    title: 'AP Physics C 3D Simulation Platform',
    description: 'Calculus-based interactive 3D physics simulation platform for AP Physics C Electricity & Magnetism and Mechanics, featuring 3D Electric Field & Potential sandboxes, Lorentz force trajectory integration, and an interactive Circuit Workbench with an MNA solver.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AP Physics C 3D Simulation Platform',
    description: 'Calculus-based interactive 3D physics simulation platform for AP Physics C Electricity & Magnetism and Mechanics, featuring 3D Electric Field & Potential sandboxes, Lorentz force trajectory integration, and an interactive Circuit Workbench with an MNA solver.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} ${newsreader.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
