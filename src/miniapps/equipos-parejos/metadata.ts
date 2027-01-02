import type { MiniappDescriptor } from '../../lib/miniapp-registry';

// `publishedAt` is the expected merge date; adjust it if the merge moves.
export const metadata = {
  id: 'equipos-parejos',
  slug: 'equipos-parejos',
  status: 'published',
  publishedAt: '2026-12-28',
  category: 'everyday',
  presentation: 'focused',
  icon: '/brand/equipos-parejos/icon.svg',
  copy: {
    es: {
      title: 'Equipos parejos',
      description: 'Arma equipos equilibrados en segundos.',
    },
    en: {
      title: 'Even Teams',
      description: 'Make balanced teams in seconds.',
    },
  },
} as const satisfies MiniappDescriptor;
