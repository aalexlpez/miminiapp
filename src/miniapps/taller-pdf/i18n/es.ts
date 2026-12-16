// TP-01/I1: working labels of the technical prototype, not the final copy.
export const labels = {
  heading: 'Taller PDF · prototipo técnico',
  choose: 'Elegir archivos',
  example: 'Probar con un ejemplo',
  download: 'Descargar PDF',
  pages: 'páginas',
  rotate: 'Girar',
  remove: 'Quitar',
  earlier: 'Mover antes',
  later: 'Mover después',
  protected:
    'Este PDF está protegido con contraseña o restricciones. Por ahora no podemos abrirlo.',
  damaged: 'No pudimos leer un archivo. Puede estar dañado.',
  unsupported: 'Ese tipo de archivo no se puede usar.',
  failed: 'No pudimos crear el PDF. Inténtalo de nuevo.',
  noscript: 'Taller PDF necesita JavaScript.',
};

export type TallerPdfLabels = typeof labels;
