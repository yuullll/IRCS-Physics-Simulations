import type { Metadata } from 'next';
import { SharedSceneLoader } from '@/components/lab/SharedSceneLoader';
import { PLATFORM_SITE_TITLE, getMetadataIconsForCourse } from '@/lib/routes';

export const metadata: Metadata = {
  title: `Shared Scene | ${PLATFORM_SITE_TITLE}`,
  description:
    'Interactive shared 3D physics simulation configuration on the AP Physics C Simulation Platform.',
  icons: getMetadataIconsForCourse('em'),
};

export default function SharedScenePage() {
  return <SharedSceneLoader />;
}
