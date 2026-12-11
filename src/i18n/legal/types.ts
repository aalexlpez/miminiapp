/**
 * Institutional pages (ADR-MMA-030, PROD-15). Each body entry is one block of
 * light markup, rendered by `src/lib/rich-text.ts`:
 * - a block starting with "- " is a list item; consecutive items form a list;
 * - `{{storage}}` and `{{history}}` place the privacy tables;
 * - inline: **strong**, `code`, [text](page:legal | /path | https://…);
 * - [PENDIENTE: …] / [PENDING: …] are owner details still missing (PEND-017).
 */
export interface LegalSection {
  title: string;
  body: readonly string[];
}

export interface LegalPage {
  title: string;
  description: string;
  /** Last update shown under the heading; omitted where it does not apply. */
  updated?: string;
  sections: Readonly<Record<string, LegalSection>>;
}

export type StorageArea = 'local' | 'session';

export interface StorageEntry {
  area: StorageArea;
  purpose: string;
  duration: string;
}

export interface PrivacyPage extends LegalPage {
  /** Keyed by the real browser storage key; must match the code (PRIV-01). */
  storage: {
    caption: string;
    headers: { key: string; area: string; purpose: string; duration: string };
    areas: Readonly<Record<StorageArea, string>>;
    entries: Readonly<Record<string, StorageEntry>>;
  };
  history: {
    caption: string;
    headers: { date: string; change: string };
    entries: Readonly<Record<string, { date: string; change: string }>>;
  };
}

export interface LegalCopy {
  updatedLabel: string;
  contents: string;
  pending: string;
  privacy: PrivacyPage;
  legal: LegalPage;
  credits: LegalPage;
}
