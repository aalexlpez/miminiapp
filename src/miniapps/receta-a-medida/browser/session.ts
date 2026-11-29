import { readAmount } from '../domain/amount';
import { findReference, readRecipe } from '../domain/recipe';

export const sessionKey = 'miminiapp.receta-a-medida.v1';

export type Recipe = {
  text: string;
  original: string;
  target: string;
  reference: { raw: string; available: string } | null;
  isExample: boolean;
};

export type SessionWarning = 'invalid' | 'unavailable' | 'clearFailed';

export const validServings = (value: string) => /^[1-9][0-9]?$/.test(value);

function parseSession(raw: string): Recipe | null {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object') return null;
  const { text, original, target, reference, isExample } = value as Partial<
    Record<keyof Recipe, unknown>
  >;
  if (
    typeof text !== 'string' ||
    typeof original !== 'string' ||
    (original && !validServings(original)) ||
    typeof target !== 'string' ||
    (target && !validServings(target)) ||
    typeof isExample !== 'boolean'
  )
    return null;
  const parsed = readRecipe(text);
  if (parsed.error) return null;
  if (reference === null)
    return { text, original, target, reference, isExample };
  if (!reference || typeof reference !== 'object') return null;
  const { raw: line, available } = reference as Partial<
    Record<keyof NonNullable<Recipe['reference']>, unknown>
  >;
  if (
    typeof line !== 'string' ||
    typeof available !== 'string' ||
    !findReference(parsed.lines, line) ||
    !readAmount(available)?.top
  )
    return null;
  return {
    text,
    original,
    target,
    reference: { raw: line, available },
    isExample,
  };
}

export function restoreRecipeSession(): {
  recipe?: Recipe;
  warning?: SessionWarning;
} {
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(sessionKey);
  } catch {
    return { warning: 'unavailable' };
  }
  if (raw === null) return {};
  try {
    const recipe = parseSession(raw);
    if (recipe) return { recipe };
  } catch {
    // Invalid JSON is handled like an incompatible session.
  }
  clearRecipeSession();
  return { warning: 'invalid' };
}

export function saveRecipeSession(recipe: Recipe): SessionWarning | null {
  try {
    window.sessionStorage.setItem(sessionKey, JSON.stringify(recipe));
    return null;
  } catch {
    return 'unavailable';
  }
}

export function clearRecipeSession(): SessionWarning | null {
  try {
    window.sessionStorage.removeItem(sessionKey);
    return null;
  } catch {
    return 'clearFailed';
  }
}
