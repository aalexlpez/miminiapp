import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'equipos-parejos',
  slug: 'equipos-parejos',
  status: 'draft',
  category: 'everyday',
  presentation: 'focused',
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
