import type { MiniappDescriptor } from '../../lib/miniapp-registry';

// Listed in staging on the owner's approval of Q6 (TP-01, 2026-12-16).
// Named MimoPDF by the owner on 2026-12-17 (formerly Taller PDF); the slug
// stays `taller-pdf`.
// `publishedAt` is the expected merge date (owner's approval of the PR,
// 2026-12-17); it is adjusted in the PR if the merge falls on another day.
export const metadata = {
  id: 'taller-pdf',
  slug: 'taller-pdf',
  status: 'published',
  publishedAt: '2026-12-17',
  category: 'productivity',
  presentation: 'focused',
  icon: '/brand/taller-pdf/icon.svg',
  copy: {
    es: {
      title: 'MimoPDF',
      description: 'Une, separa, ordena y gira tus PDF sin subirlos.',
    },
    en: {
      title: 'MimoPDF',
      description:
        'Merge, split, reorder and rotate PDFs without uploading them.',
    },
  },
} as const satisfies MiniappDescriptor;
