import type { MiniappDescriptor } from '../../lib/miniapp-registry';

// TP-01: draft and unregistered until the owner approves the table's look
// and the staging listing (TP-01, Q5 and Q6).
export const metadata = {
  id: 'taller-pdf',
  slug: 'taller-pdf',
  status: 'draft',
  category: 'productivity',
  presentation: 'focused',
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
