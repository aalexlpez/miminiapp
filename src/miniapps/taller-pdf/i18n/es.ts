/**
 * Taller PDF in Spanish (ficha v01, «Textos de referencia»). Latin American
 * neutral Spanish, «tú», and “ ” for visible quotes (docs/standards/LANGUAGE.md).
 * `{n}`, `{name}`, `{limit}`… are filled in by the interface.
 */
export const labels = {
  drop: {
    title: 'Suelta tus PDF o fotos aquí',
    promise: 'Une, separa, ordena y gira. Sin subir nada.',
    choose: 'Elegir archivos',
    camera: 'Tomar foto',
    example: 'Probar con un ejemplo',
    dropping: 'Suelta para agregar',
  },
  tools: {
    label: 'Acciones de la mesa',
    add: 'Agregar',
    rotateAll: 'Girar todas',
    selectAll: 'Seleccionar todas',
    clearSelection: 'Quitar selección',
    undo: 'Deshacer',
    redo: 'Rehacer',
    startOver: 'Empezar de nuevo',
    startOverConfirm: '¿Vaciar la mesa? Se quitan todas las páginas.',
    startOverYes: 'Vaciar la mesa',
    cancel: 'Cancelar',
  },
  table: {
    label: 'Mesa de páginas',
    help: 'Flechas para moverte, Espacio para seleccionar, Alt + flechas para mover, R para girar y Supr para quitar.',
    page: 'Página {n}',
    pageOf: 'Página {n}, de “{name}”',
    turned: 'girada {deg}°',
    selected: 'seleccionada',
    noPreview: 'Sin vista previa',
    select: 'Seleccionar página {n}',
    rotate: 'Girar',
    rotatePage: 'Girar página {n}',
    remove: 'Quitar',
    earlier: 'Mover antes',
    later: 'Mover después',
    view: 'Ver en grande',
    more: 'Más acciones de la página {n}',
    loading: 'Abriendo tus archivos…',
  },
  viewer: {
    label: 'Página {n} de {total}',
    previous: 'Página anterior',
    next: 'Página siguiente',
    close: 'Cerrar',
  },
  bar: {
    download: 'Descargar PDF · {n} páginas',
    downloadOne: 'Descargar PDF · 1 página',
    selected: '{n} seleccionadas',
    selectedOne: '1 seleccionada',
    saveSelected: 'Guardar solo estas',
    working: 'Preparando tu PDF…',
  },
  removed: 'Quitaste {n} páginas',
  removedOne: 'Quitaste 1 página',
  announce: {
    moved: 'Página {from} movida a la posición {to}',
    rotated: 'Página {n} girada',
    rotatedMany: '{n} páginas giradas',
    removed: 'Quitaste {n} páginas',
    removedOne: 'Quitaste 1 página',
    added: 'Listo: {n} páginas en la mesa',
    undone: 'Deshecho',
    redone: 'Rehecho',
    emptied: 'La mesa quedó vacía',
  },
  errors: {
    protected:
      'Este PDF está protegido con contraseña o restricciones. Por ahora no podemos abrirlo.',
    damaged: 'No pudimos leer “{name}”. Puede estar dañado.',
    unsupported: '“{name}” no es un PDF ni una foto. Usa PDF, JPG, PNG o WebP.',
    heic: 'Este navegador no abre fotos HEIC del iPhone. Ábrela en Safari, o en el iPhone elige “Más compatible” en Configuración › Cámara › Formatos.',
    limit: 'No cabe todo: el máximo es {limit}. Agregamos lo que entró.',
    limitFiles: '20 archivos',
    limitPages: '200 páginas',
    limitBytes: '50 MB en total',
    write: 'No pudimos crear el PDF. Inténtalo de nuevo.',
    timeout: 'Esto tardó demasiado y lo detuvimos. Prueba con menos páginas.',
    dismiss: 'Cerrar aviso',
  },
  example: {
    contract: 'Contrato de renta.pdf',
    proof: 'Comprobante de domicilio.pdf',
  },
  files: {
    edited: '{name}-editado.pdf',
    merged: 'unido.pdf',
  },
  privacy:
    'Gratis y sin cuenta. Tus archivos no salen de este dispositivo: no se suben ni se guardan.',
  noscript:
    'Taller PDF necesita JavaScript para trabajar con tus archivos en el navegador.',
};

export type TallerPdfLabels = typeof labels;
