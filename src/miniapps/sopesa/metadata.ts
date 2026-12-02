import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'sopesa',
  slug: 'sopesa',
  status: 'published',
  publishedAt: '2026-12-02',
  category: 'everyday',
  presentation: 'focused',
  icon: '/brand/sopesa/icon.svg',
  copy: {
    es: {
      title: 'Sopesa',
      description: 'Compara opciones según lo que te importa.',
    },
    en: {
      title: 'Weigh It Up',
      description: 'Compare options by what matters to you.',
    },
  },
} as const satisfies MiniappDescriptor;
