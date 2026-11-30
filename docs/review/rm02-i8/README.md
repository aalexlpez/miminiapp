# RM-02/I8 · Medidas visuales para la cocina

La lista usa dibujos según cómo se mide cada ingrediente. Los huevos muestran las piezas enteras y un vasito para la parte batida. Las piezas frescas muestran el corte. Las tazas, cucharas y vasos de yogur marcan el nivel. Los botes, las latas y los sobres admiten tanto una guía visual como una medida en gramos o mililitros si el contenido por envase figura en la receta.

**Capturas de Chromium.** Lista mixta en claro y oscuro y paneles de huevo, taza, cuchara y sobre. [320 px](lista-320.png) · [393 px](lista-393.png) · [Paneles de medida](paneles.png).

## Comprobaciones

- De 8 a 11 raciones, medio bote de 400 g indica «Pesa 275 g», medio sobre de 16 g indica «Pesa 11 g» y media lata de 320 ml indica «Mide 220 ml». «Cantidad exacta» muestra la cantidad ajustada en la unidad original del envase. Los rangos, las pizcas, el texto al gusto y las líneas ambiguas conservan su tratamiento. Para el alga kombu, la lista indica «≈ 0,69» y permite consultar `11/16`.
- La copia de las líneas ya reconocidas coincide carácter por carácter con I7 (`66a4295`), por raciones y por ingrediente, en ES y EN. El caso inglés `jar of 400 g sauce`, antes marcado para revisión, ahora se reconoce y se escala a `11/16` o `¾` según el modo. Se admite el peso o volumen por envase en el nombre o mediante una nota explícita como «16 g por sobre».
- Las guías aparecen en el resultado confirmado. El editor usa una lista compacta mientras calcula la vista previa para mantener el campo de referencia en su sitio al teclear. El recorrido de movimiento volvió a pasar con la tolerancia de 1 px en Chromium de escritorio y móvil.
- Pasan 586 pruebas unitarias, 41 de componentes y las 38 pruebas de navegador de Receta a medida. También pasan tipos, lint y compilación. Axe no señala infracciones en los paneles probados en ES y EN. La auditoría manual aplicó las guías frontend locales y el detector de Impeccable devolvió cero hallazgos.
- El JS y CSS propios suman 40 500 B sin comprimir en cada idioma. El presupuesto de 40 KiB deja 460 B de margen. La regresión conjunta y la comprobación en dispositivos físicos forman parte de I9.

## Ajuste de ilustraciones

Al revisar las capturas con el propietario, el sobre y la cuchara resultaban difíciles de reconocer y la taza carecía de rasgos de medición. Se consultaron los SVG de Tabler y la taza de IconPark. La app usa dibujos propios con la región marcada ajustada a cada porción. [Tabler Icons](https://github.com/tabler/tabler-icons) · [IconPark](https://github.com/bytedance/IconPark).

La taza distingue pico, asa y graduaciones. El sobre tiene sellos y un borde rasgado. La cuchara se ve en diagonal y el vasito de huevo batido tiene graduaciones. El contorno recorta el relleno en cada dibujo. [Antes y después a 320 y 393 px](comparativa-ilustraciones.png).

Pasan tipos, compilación y las 38 pruebas de navegador. En las capturas se comprobó que cada relleno usa su propio contorno al coexistir las miniaturas y el panel. La compilación pesa 40 714 B de JS y CSS propios en cada idioma, dentro del límite de 40 KiB.

## Reconocimiento de medidas habituales

Al ajustar la receta de 6 a 8 raciones, los huevos muestran un huevo con «×5» junto al vasito con la parte batida. La cuchara de vainilla y la barra de mantequilla muestran un dibujo entero y otro con la porción marcada. A 6 raciones, las tres medidas tienen su icono junto al nombre. [Comparativa a 393 px](reconocimiento-medidas.png).

El reconocimiento cubre variantes como «una cuchara», «cucharita», «tazón», «botella», «bolsa», «tableta» y «rodaja», con sus equivalentes habituales en inglés. El texto copiado conserva las unidades escritas en la receta. Una barra admite una equivalencia en gramos cuando la receta indica su peso por unidad. Los contornos se comparten en el HTML y el JS y CSS propios suman 40 934 B en cada idioma.

Pasan 608 pruebas unitarias, 41 de componentes y las 10 del recorrido de medidas visuales en Chromium de escritorio y móvil. El nuevo caso verifica los tres iconos, la cantidad exacta del panel, la devolución del foco, la copia completa y el ancho de 320 px.
