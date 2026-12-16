import type { MiniappDescriptor } from '../../lib/miniapp-registry';

// Listed in staging on the owner's approval of Q6 (TP-01, 2026-12-16).
// `publishedAt` is set to the real merge date in I6.
export const metadata = {
  id: 'taller-pdf',
  slug: 'taller-pdf',
  status: 'published',
  publishedAt: '2026-12-16',
  category: 'productivity',
  presentation: 'focused',
  icon: '/brand/taller-pdf/icon.svg',
  copy: {
    es: {
      title: 'Taller PDF',
      description: 'Une, separa, ordena y gira tus PDF sin subirlos.',
    },
    en: {
      title: 'PDF Workshop',
      description:
        'Merge, split, reorder and rotate PDFs without uploading them.',
    },
  },
} as const satisfies MiniappDescriptor;
