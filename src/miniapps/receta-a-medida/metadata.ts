import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'receta-a-medida',
  slug: 'receta-a-medida',
  status: 'published',
  publishedAt: '2026-11-29',
  category: 'calculator',
  presentation: 'focused',
  icon: '/brand/receta-a-medida/icon.webp',
  copy: {
    es: {
      title: 'Receta a medida',
      description:
        'Ajusta una receta a tus porciones o a la cantidad que tienes de un ingrediente.',
    },
    en: {
      title: 'Recipe Resizer',
      description:
        'Scale a recipe by servings or by how much of one ingredient you have.',
    },
  },
} as const satisfies MiniappDescriptor;
