import type { Metadata } from 'next';
import SimulationCockpit from '@/components/SimulationCockpit';
import { getMetadataForRoute } from '@/lib/routes';

const homeMeta = getMetadataForRoute({ kind: 'home' });

export const metadata: Metadata = {
  title: homeMeta.title,
  description: homeMeta.description,
  icons: homeMeta.icons,
  openGraph: {
    title: homeMeta.title,
    description: homeMeta.description,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: homeMeta.title,
    description: homeMeta.description,
  },
};

export default function HomePage() {
  return <SimulationCockpit initialRoute={{ kind: 'home' }} />;
}
