import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'cuentas-claras',
  slug: 'cuentas-claras',
  status: 'published',
  publishedAt: '2026-12-10',
  category: 'calculator',
  presentation: 'focused',
  icon: '/brand/cuentas-claras/icon.svg',
  copy: {
    es: {
      title: 'Cuentas claras',
      description: 'Reparte gastos con el mínimo de pagos.',
    },
    en: {
      title: 'All Square',
      description: 'Split expenses with the fewest payments.',
    },
  },
} as const satisfies MiniappDescriptor;
