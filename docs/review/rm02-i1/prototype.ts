import { examples } from '../../../src/miniapps/receta-a-medida/copy';
import {
  amount,
  formatAmount,
  ingredientFactor,
  multiply,
  readAmount,
  servingsFactor,
  type Amount,
} from '../../../src/miniapps/receta-a-medida/domain/amount';
import {
  findReference,
  readRecipe,
  scaleIngredient,
  type RecipeLine,
} from '../../../src/miniapps/receta-a-medida/domain/recipe';

const translations = {
  es: {
    title: 'Receta a medida',
    sourceLabel: 'Tu receta',
    sourcePrompt: 'Pega los ingredientes',
    originalLabel: 'Raciones originales',
    desiredLabel: 'Raciones que quiero',
    example: 'Probar con 2 huevos',
    viewResult: 'Ver ajuste',
    resultHeading: 'Ingredientes ajustados',
    servingsMode: 'Volver a raciones',
    confirm: 'Usar cantidad',
    cancel: 'Cancelar',
    manualLabel: 'Texto listo para copiar',
    closeManual: 'Volver al resultado',
    hint: 'Toca una cantidad para ajustar toda la receta.',
    edit: 'Editar',
    hide: 'Ocultar',
    ingredient: 'ingrediente',
    ingredients: 'ingredientes',
    before: 'Antes',
    asWritten: 'Tal cual',
    review: 'Revisar',
    reviewQuantity: 'Revisar cantidad',
    byServings: 'Por raciones',
    from: 'De',
    to: 'a',
    fromIngredient: 'Según',
    serving: 'ración',
    servings: 'raciones',
    have: 'Tengo',
    preview: 'Previsualización',
    badAmount: 'Introduce una cantidad positiva.',
    badServings: 'Introduce entre 1 y 99 raciones.',
    limited: 'Hasta 60 líneas y 4.000 caracteres.',
    unrecognized: 'Escribe una cantidad al principio de cada línea.',
    placeholder: 'Por ejemplo: 3 huevos\n150 g de harina',
    change: 'Cambiar cantidad de',
    less: 'Menos raciones',
    more: 'Más raciones',
    copy: 'Copiar ingredientes',
    copying: 'Copiando…',
    copied: 'Copiado',
    copiedStatus: 'Ingredientes copiados.',
    copyError: 'Selecciona el texto y cópialo manualmente.',
    reviewCopy: 'Revisa las líneas que conservaron su cantidad original.',
    light: 'Modo claro',
    dark: 'Modo oscuro',
  },
  en: {
    title: 'Recipe Resizer',
    sourceLabel: 'Your recipe',
    sourcePrompt: 'Paste the ingredients',
    originalLabel: 'Original servings',
    desiredLabel: 'Servings I want',
    example: 'Try the pancake recipe',
    viewResult: 'See adjustment',
    resultHeading: 'Adjusted ingredients',
    servingsMode: 'Back to servings',
    confirm: 'Use this amount',
    cancel: 'Cancel',
    manualLabel: 'Text ready to copy',
    closeManual: 'Back to ingredients',
    hint: 'Tap an amount to scale the whole recipe.',
    edit: 'Edit',
    hide: 'Hide',
    ingredient: 'ingredient',
    ingredients: 'ingredients',
    before: 'Before',
    asWritten: 'As written',
    review: 'Review',
    reviewQuantity: 'Check amount',
    byServings: 'By servings',
    from: 'From',
    to: 'to',
    fromIngredient: 'Based on',
    serving: 'serving',
    servings: 'servings',
    have: 'I have',
    preview: 'Preview',
    badAmount: 'Enter an amount greater than zero.',
    badServings: 'Enter between 1 and 99 servings.',
    limited: 'Up to 60 lines and 4,000 characters.',
    unrecognized: 'Put an amount at the start of each line.',
    placeholder: 'For example: 3 eggs\n150 g flour',
    change: 'Change amount of',
    less: 'Fewer servings',
    more: 'More servings',
    copy: 'Copy ingredients',
    copying: 'Copying…',
    copied: 'Copied',
    copiedStatus: 'Ingredients copied.',
    copyError: 'Select this text and copy it manually.',
    reviewCopy: 'Review the lines that kept their original amounts.',
    light: 'Light mode',
    dark: 'Dark mode',
  },
};

type Language = keyof typeof translations;
type Reference = { raw: string; available: Amount };
type Row = {
  source: RecipeLine;
  item: HTMLLIElement;
  quantity?: HTMLElement;
  before?: HTMLElement;
  edit?: HTMLButtonElement;
  printable: string;
};

function byId<ElementType extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as ElementType;
}

const root = document.documentElement;
const source = byId<HTMLDetailsElement>('source');
const ingredients = byId<HTMLTextAreaElement>('ingredients');
const original = byId<HTMLInputElement>('original');
const desired = byId<HTMLInputElement>('desired');
const result = byId('result');
const rows = byId('rows');
const draft = byId<HTMLFormElement>('draft');
const available = byId<HTMLInputElement>('available');
const copy = byId<HTMLButtonElement>('copy');
const manual = byId('manual');
const manualText = byId<HTMLTextAreaElement>('manualText');
const theme = byId<HTMLButtonElement>('theme');
const localeButton = byId<HTMLButtonElement>('locale');
const sourceError = byId('sourceError');
const draftStatus = byId('draftStatus');
const reviewButton = byId<HTMLButtonElement>('review');

let locale: Language = 'es';
let words = translations[locale];
let visible: Row[] = [];
let reference: Reference | null = null;
let editing: Row | null = null;
let inputError = false;
let copyState: 'idle' | 'pending' | 'success' = 'idle';
let request = 0;
let resetCopyTimer: ReturnType<typeof setTimeout> | undefined;
let motion: Animation[] = [];

const setText = (node: Element, text: string) => {
  if (node.textContent !== text) node.textContent = text;
};

const servingCount = (value: string) =>
  /^[1-9][0-9]?$/.test(value.trim()) ? Number(value) : null;
const servingsWord = (value: number) =>
  value === 1 ? words.serving : words.servings;
const approximateUnits = /^(kg|mg|g|ml|cl|dl|l|oz|lbs?|fl oz)$/i;
const ingredientWord = (count: number) =>
  count === 1 ? words.ingredient : words.ingredients;

function amountText(
  quantity: Amount,
  mode: Parameters<typeof formatAmount>[2] = 'exact',
) {
  const shown = formatAmount(quantity, locale, mode);
  return (shown.approximate ? '≈ ' : '') + shown.text;
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  text = '',
) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function setTheme(dark: boolean) {
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  theme.setAttribute('aria-label', dark ? words.light : words.dark);
}

function updateSourceLabel() {
  setText(
    byId('sourceLabel'),
    visible.length
      ? visible.length + ' ' + ingredientWord(visible.length)
      : words.sourceLabel,
  );
  setText(
    byId('sourceAction'),
    !visible.length && source.open ? '' : source.open ? words.hide : words.edit,
  );
}

function labelInterface() {
  const ids = [
    'title',
    'sourcePrompt',
    'originalLabel',
    'desiredLabel',
    'example',
    'viewResult',
    'resultHeading',
    'servingsMode',
    'confirm',
    'cancel',
    'manualLabel',
    'closeManual',
    'hint',
  ] as const;
  for (const id of ids) setText(byId(id), words[id]);
  document.title = words.title;
  root.lang = locale;
  ingredients.placeholder = words.placeholder;
  localeButton.textContent = locale === 'es' ? 'EN' : 'ES';
  localeButton.setAttribute(
    'aria-label',
    locale === 'es' ? 'EN · Switch to English' : 'ES · Cambiar a español',
  );
  byId('less').setAttribute('aria-label', words.less);
  byId('more').setAttribute('aria-label', words.more);
  setTheme(root.dataset.theme === 'dark');
}

function renderRows(lines: RecipeLine[]) {
  const fragment = document.createDocumentFragment();
  visible = [];
  for (const line of lines) {
    if (line.kind === 'preparation') continue;
    const item = element('li', '');
    const row = { source: line, item, printable: line.raw } as Row;
    if (line.kind === 'amount') {
      const details = element('div', '');
      details.append(element('span', 'ingredient-name', line.after.trim()));
      row.before = element('span', 'original');
      details.append(row.before);
      if (findReference(lines, line.raw)) {
        row.edit = element('button', 'quantity');
        row.edit.type = 'button';
        row.edit.setAttribute('aria-expanded', 'false');
        row.edit.addEventListener('click', () => openEditor(row));
      }
      row.quantity = row.edit ?? element('strong', 'quantity');
      const inner = element('div', 'ingredient');
      inner.append(row.quantity, details);
      item.append(inner);
    } else {
      const details = element('div', '');
      details.append(
        element('span', 'ingredient-name', line.raw),
        element(
          'span',
          line.kind === 'review' ? 'row-note review' : 'row-note',
          line.kind === 'review' ? words.reviewQuantity : words.asWritten,
        ),
      );
      const inner = element('div', 'ingredient plain');
      inner.append(details);
      item.append(inner);
    }
    visible.push(row);
    fragment.append(item);
  }
  rows.replaceChildren(fragment);
}

function refreshCopy(hasAmounts: boolean, invalid: boolean) {
  copy.disabled = !hasAmounts || !!editing || invalid;
  copy.setAttribute(
    'aria-disabled',
    String(copy.disabled || copyState === 'pending'),
  );
  copy.toggleAttribute('data-copied', copyState === 'success');
  setText(
    byId('copyLabel'),
    copyState === 'success'
      ? words.copied
      : copyState === 'pending'
        ? words.copying
        : words.copy,
  );
}

function refresh() {
  const count = servingCount(original.value);
  const wanted = servingCount(desired.value) ?? count;
  const invalidOriginal = !!original.value.trim() && !count;
  const invalidDesired =
    !!desired.value.trim() && !!count && !servingCount(desired.value);
  const invalid = inputError || invalidOriginal || invalidDesired;
  original.setAttribute('aria-invalid', String(invalidOriginal));
  desired.setAttribute('aria-invalid', String(invalidDesired));
  if (!inputError)
    setText(sourceError, invalidOriginal ? words.badServings : '');
  setText(byId('desiredError'), invalidDesired ? words.badServings : '');
  const editSource = editing?.source.kind === 'amount' ? editing.source : null;
  const newAmount = editSource ? readAmount(available.value) : null;
  const preview =
    newAmount?.top && editSource
      ? { raw: editSource.raw, available: newAmount }
      : null;
  const active = preview ?? reference;
  const base = visible.find(
    (row) => row.source.kind === 'amount' && row.source.raw === active?.raw,
  )?.source;
  const factor =
    active && base?.kind === 'amount'
      ? ingredientFactor(base.quantities[0], active.available)
      : servingsFactor(count, wanted);
  const ratio = factor ?? amount(1n);
  const total = count && active ? multiply(amount(BigInt(count)), ratio) : null;
  const adjusted = total
    ? amountText(total, 'yield')
    : wanted
      ? String(wanted)
      : amountText(ratio);
  const units = wanted
    ? servingsWord(
        total?.top === total?.bottom && total ? 1 : total ? 2 : wanted,
      )
    : '';
  const basis =
    active && base?.kind === 'amount'
      ? (preview ? words.preview + ' · ' : '') +
        words.fromIngredient +
        ' ' +
        amountText(active.available) +
        ' ' +
        base.after.trim()
      : wanted && count && wanted !== count
        ? words.from + ' ' + count + ' ' + words.to + ' ' + wanted
        : count
          ? words.byServings
          : words.resultHeading;
  setText(byId('basis'), basis);
  setText(byId('yield'), wanted ? adjusted : '×' + adjusted);
  setText(byId('yieldUnit'), units);
  setText(byId('factor'), wanted ? '×' + amountText(ratio) : '');
  byId('servingsControl').hidden = !count || !!reference || !!editing;
  byId('servingsMode').hidden = !reference;
  if (count && document.activeElement !== desired)
    desired.value = String(wanted ?? count);
  byId<HTMLButtonElement>('less').disabled = !wanted || wanted <= 1;
  byId<HTMLButtonElement>('more').disabled = !wanted || wanted >= 99;

  if (editing) {
    const badInput = !!available.value.trim() && !newAmount?.top;
    available.setAttribute('aria-invalid', String(badInput));
    draftStatus.classList.toggle('error', badInput);
    setText(draftStatus, badInput ? words.badAmount : '');
  }
  byId<HTMLButtonElement>('confirm').disabled = !newAmount?.top || invalid;

  const hasAmounts = visible.some((row) => row.source.kind === 'amount');
  for (const row of visible) {
    if (row.source.kind !== 'amount' || !row.quantity || !row.before) continue;
    const scaled = scaleIngredient(row.source, ratio);
    const isReference = row.source.raw === reference?.raw;
    const measured =
      approximateUnits.test(row.source.unit ?? '') &&
      ratio.top !== ratio.bottom &&
      row.source.raw !== active?.raw;
    const next = scaled.quantities
      .map((value) => amountText(value, measured ? 'graduated' : 'exact'))
      .join('–');
    const previous = row.source.quantities
      .map((value) => amountText(value))
      .join('–');
    setText(row.quantity, next);
    setText(row.before, next === previous ? '' : words.before + ' ' + previous);
    row.before.hidden = next === previous;
    row.printable = row.source.before + next + row.source.after;
    row.item.classList.toggle('reference', isReference);
    if (row.edit) {
      row.edit.disabled = invalid;
      row.edit.setAttribute(
        'aria-label',
        words.change + ' ' + row.source.after.trim() + ' · ' + next,
      );
    }
  }
  const toReview = visible.filter((row) => row.source.kind === 'review').length;
  reviewButton.hidden = toReview === 0;
  setText(reviewButton, words.review + ' ' + toReview);
  byId('hint').hidden = !hasAmounts || !!editing || !!reference;
  byId<HTMLButtonElement>('viewResult').disabled = !hasAmounts || invalid;
  result.hidden = visible.length === 0;
  updateSourceLabel();
  refreshCopy(hasAmounts, invalid);
}

function resetCopy() {
  request++;
  clearTimeout(resetCopyTimer);
  copyState = 'idle';
  setText(byId('copyStatus'), '');
  manual.hidden = true;
}

function refreshRecipe() {
  resetCopy();
  closeEditor(false);
  const parsed = readRecipe(ingredients.value);
  inputError = !!parsed.error;
  ingredients.setAttribute('aria-invalid', String(inputError));
  if (inputError) {
    setText(sourceError, words.limited);
  } else {
    if (reference && !findReference(parsed.lines, reference.raw))
      reference = null;
    renderRows(parsed.lines);
  }
  refresh();
  if (
    !inputError &&
    ingredients.value.trim() &&
    !visible.some((row) => row.source.kind === 'amount')
  ) {
    setText(sourceError, words.unrecognized);
  }
}

function goToResult() {
  source.open = false;
  const heading = byId('resultHeading');
  heading.focus({ preventScroll: true });
  if (byId('basis').getBoundingClientRect().top > innerHeight / 2)
    result.scrollIntoView({ block: 'start' });
}

function openEditor(row: Row) {
  if (row.source.kind !== 'amount' || !row.edit) return;
  if (editing === row) {
    closeEditor(true);
    refresh();
    return;
  }
  resetCopy();
  closeEditor(false);
  editing = row;
  row.edit.setAttribute('aria-expanded', 'true');
  row.edit.setAttribute('aria-controls', 'draft');
  row.item.append(draft);
  setText(byId('draftLabel'), words.have + ' · ' + row.source.after.trim());
  available.value = '';
  draft.hidden = false;
  refresh();
  available.focus();
}

function closeEditor(restoreFocus: boolean) {
  if (!editing) return;
  const previous = editing.edit;
  previous?.setAttribute('aria-expanded', 'false');
  previous?.removeAttribute('aria-controls');
  editing = null;
  draft.hidden = true;
  rows.after(draft);
  if (restoreFocus) previous?.focus();
}

function markReference(row: Row) {
  for (const effect of motion) effect.cancel();
  motion = [];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dot = document.querySelector('.rule b')!;
  const timing = { duration: 195, easing: 'cubic-bezier(.2,.75,.3,1)' };
  motion.push(
    dot.animate(
      [
        { transform: 'translateY(-13px)', opacity: 0.5 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      timing,
    ),
    row.quantity!.animate([{ opacity: 0.65 }, { opacity: 1 }], timing),
  );
}

async function copyRecipe() {
  if (copy.disabled || copyState === 'pending') return;
  const yieldText = [byId('yield').textContent, byId('yieldUnit').textContent]
    .filter(Boolean)
    .join(' ');
  const header = [
    words.resultHeading,
    byId('basis').textContent,
    yieldText,
    byId('factor').textContent,
  ]
    .filter((part, index, parts) => part && parts.indexOf(part) === index)
    .join(' · ');
  const warning = visible.some((row) => row.source.kind === 'review')
    ? '\n' + words.reviewCopy + '\n'
    : '';
  const text =
    header +
    '\n' +
    warning +
    '\n' +
    visible.map((row) => row.printable).join('\n');
  resetCopy();
  const pending = request;
  copyState = 'pending';
  refresh();
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // The same content is available to select when clipboard access fails.
  }
  if (pending !== request) return;
  if (ok) {
    copyState = 'success';
    setText(byId('copyStatus'), words.copiedStatus);
    resetCopyTimer = setTimeout(() => {
      resetCopy();
      refresh();
    }, 2100);
  } else {
    copyState = 'idle';
    manual.hidden = false;
    manualText.value = text;
    setText(byId('copyStatus'), words.copyError);
    manualText.focus();
    manualText.select();
  }
  refresh();
}

ingredients.addEventListener('input', refreshRecipe);
source.addEventListener('toggle', updateSourceLabel);
original.addEventListener('input', () => {
  resetCopy();
  refresh();
});
desired.addEventListener('input', () => {
  resetCopy();
  refresh();
});
byId('viewResult').addEventListener('click', goToResult);
byId('example').addEventListener('click', () => {
  ingredients.value = examples[locale].text;
  original.value = examples[locale].servings;
  desired.value = examples[locale].servings;
  reference = null;
  refreshRecipe();
  goToResult();
});
for (const [id, step] of [
  ['less', -1],
  ['more', 1],
] as const) {
  byId(id).addEventListener('click', () => {
    const value = servingCount(desired.value) ?? servingCount(original.value);
    if (!value || value + step < 1 || value + step > 99) return;
    desired.value = String(value + step);
    resetCopy();
    refresh();
  });
}
byId('servingsMode').addEventListener('click', () => {
  reference = null;
  resetCopy();
  refresh();
  byId('resultHeading').focus({ preventScroll: true });
});
available.addEventListener('input', refresh);
draft.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = readAmount(available.value);
  if (
    !editing ||
    editing.source.kind !== 'amount' ||
    !value?.top ||
    byId<HTMLButtonElement>('confirm').disabled
  )
    return;
  const row = editing;
  reference = { raw: row.source.raw, available: value };
  closeEditor(true);
  refresh();
  markReference(row);
});
function cancelEditor() {
  closeEditor(true);
  refresh();
}
byId('cancel').addEventListener('click', cancelEditor);
draft.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  cancelEditor();
});
reviewButton.addEventListener('click', () => {
  const item = visible.find((row) => row.source.kind === 'review')?.item;
  if (!item) return;
  item.tabIndex = -1;
  item.focus();
});
copy.addEventListener('click', copyRecipe);
byId('closeManual').addEventListener('click', () => {
  resetCopy();
  refresh();
  copy.focus();
});
localeButton.addEventListener('click', () => {
  locale = locale === 'es' ? 'en' : 'es';
  words = translations[locale];
  labelInterface();
  refreshRecipe();
});
theme.addEventListener('click', () => setTheme(root.dataset.theme !== 'dark'));
window.visualViewport?.addEventListener('resize', () => {
  const viewport = window.visualViewport;
  const fieldFocused =
    document.activeElement instanceof HTMLInputElement ||
    document.activeElement instanceof HTMLTextAreaElement;
  root.toggleAttribute(
    'data-keyboard',
    !!viewport && fieldFocused && innerHeight - viewport.height > 130,
  );
});
setTheme(matchMedia('(prefers-color-scheme: dark)').matches);
labelInterface();
refreshRecipe();
