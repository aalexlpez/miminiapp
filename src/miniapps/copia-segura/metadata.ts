import type { MiniappDescriptor } from '../../lib/miniapp-registry';

// `publishedAt` is the expected merge date; adjust it if the merge moves.
export const metadata = {
  id: 'copia-segura',
  slug: 'copia-segura',
  status: 'published',
  publishedAt: '2026-12-28',
  category: 'productivity',
  presentation: 'focused',
  icon: '/brand/copia-segura/icon.svg',
  copy: {
    es: {
      title: 'Copia segura',
      description: 'Marca la copia de tu identificación antes de enviarla.',
    },
    en: {
      title: 'Safe Copy',
      description: 'Mark your ID copy before you send it.',
    },
  },
} as const satisfies MiniappDescriptor;
