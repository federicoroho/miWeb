# assets/

## logo-light.png / logo-dark.png

El isotipo de la barra de navegación y el favicon. `logo-light.png` es el
archivo original (círculo negro, letra blanca); `logo-dark.png` es el mismo
logo con el RGB invertido canal a canal, conservando la transparencia (círculo
blanco, letra negra). Cuál se usa depende del tema activo del sitio, no del
sistema operativo — ver "El logo y el favicon" en el README.

Si reemplazás el logo, mantené los dos nombres y volvé a generar la versión
oscura invirtiendo colores sobre el archivo nuevo.

## federico.jpg — falta cargarla

El retrato de la sección "Sobre mí". **Todavía no está**: guardá tu foto acá con
ese nombre exacto y aparece sola, sin tocar una línea de código.

    assets/federico.jpg

Mientras el archivo no exista se muestra un monograma "FR" — nunca el icono de
imagen rota.

Recomendaciones para la foto:

- Cuadrada o casi. Si no lo es, se recorta centrada.
- Mínimo 440 px de lado; con 800 px alcanza y sobra. Más grande solo hace que la
  página cargue más lento.
- Se muestra **en blanco y negro**, y recupera el color al pasar el mouse. El
  filtro está en el CSS (`.portrait img`), así que subí la foto en color: el
  archivo original queda intacto y el efecto se revierte borrando una línea.
- El encuadre está fijado en `object-position: center 32%` para que la cara
  quede en el tercio superior del círculo. Si tu foto tiene otra composición,
  ajustá ese porcentaje.
- También sirve `.png` o `.webp`: cambiá la extensión en el `<img>` del HTML.

## pmp-badge.png

Insignia oficial **Project Management Professional (PMP)®** emitida por el Project
Management Institute, descargada de Credly. PNG 680×680 con transparencia.

Es marca registrada del PMI. No la edites: nada de recolorear, aplicar filtros,
recortar, deformar ni adaptarla a la paleta del sitio. Si necesitás reemplazarla,
descargá el archivo nuevo desde tu cuenta de Credly y guardalo con este mismo
nombre — el sitio la toma automáticamente.

Se muestra a `clamp(104px, 13vw, 132px)` con `object-fit: contain`, sin caja ni
fondo, porque el badge ya es una forma cerrada.
