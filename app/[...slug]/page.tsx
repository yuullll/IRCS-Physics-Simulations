import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SimulationCockpit from '@/components/SimulationCockpit';
import {
  getAllStaticRouteParams,
  getMetadataForRoute,
  resolveRouteFromSegments,
} from '@/lib/routes';

export const dynamicParams = false;

interface PhysicsRoutePageProps {
  params: Promise<{ slug: string[] }>;
}

export function generateStaticParams(): Array<{ slug: string[] }> {
  return getAllStaticRouteParams();
}

export async function generateMetadata({ params }: PhysicsRoutePageProps): Promise<Metadata> {
  const { slug } = await params;
  const route = resolveRouteFromSegments(slug);
  if (!route) {
    return {
      title: 'Page Not Found | AP Physics C 3D Simulation Platform',
    };
  }

  const meta = getMetadataForRoute(route);
  return {
    title: meta.title,
    description: meta.description,
    icons: meta.icons,
    openGraph: {
      title: meta.title,
      description: meta.description,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
    },
  };
}

export default async function PhysicsRoutePage({ params }: PhysicsRoutePageProps) {
  const { slug } = await params;
  const route = resolveRouteFromSegments(slug);

  if (!route) {
    notFound();
  }

  return <SimulationCockpit initialRoute={route} />;
}
