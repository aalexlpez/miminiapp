import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'minifoto',
  slug: 'minifoto',
  status: 'published',
  publishedAt: '2026-12-04',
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
