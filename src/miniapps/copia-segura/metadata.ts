import type { MiniappDescriptor } from '../../lib/miniapp-registry';

export const metadata = {
  id: 'copia-segura',
  slug: 'copia-segura',
  status: 'draft',
  category: 'productivity',
  presentation: 'focused',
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
