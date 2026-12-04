import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'minifoto',
  slug: 'minifoto',
  status: 'draft',
  category: 'productivity',
  presentation: 'focused',
  icon: '/brand/minifoto/icon.svg',
  copy: {
    es: {
      title: 'Minifoto',
      description: 'Reduce tus fotos al peso que te piden.',
    },
    en: {
      title: 'Photo Shrinker',
      description: 'Shrink photos to the size a form asks for.',
    },
  },
} as const satisfies MiniappDescriptor;
