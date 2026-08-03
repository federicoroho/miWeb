# assets/

## logo-light.png / logo-dark.png

El isotipo de la barra de navegación y el favicon (la marca en forma de "F").
Los dos salen del mismo archivo fuente que me pasaste con fondo transparente:

- `logo-light.png` — trazo **negro** sobre transparente. Tema claro.
- `logo-dark.png` — el mismo trazo con el RGB invertido canal a canal,
  conservando el canal alfa intacto (trazo **blanco** sobre transparente).
  Tema oscuro.

Ambos están recortados de forma ajustada alrededor de la marca (con un margen
de ~33%), no es el archivo original de 1024×1024 tal cual — ese tiene mucho
aire alrededor y a tamaño de barra de navegación (32px) se vería como una
mancha ilegible. Cuál de los dos se usa depende del tema activo del sitio, no
del sistema operativo — ver "El logo y el favicon" en el README.

Si reemplazás el logo por otra versión: partí siempre de un archivo con fondo
**transparente**, recortalo ajustado a la marca, guardalo como `logo-light.png`
(si el trazo es oscuro) y generá `logo-dark.png` invirtiendo el RGB con el
alfa intacto — no alcanza con invertir en un editor que aplane la
transparencia, tiene que conservarse el canal alfa.

## logo-square-light.png / logo-square-dark.png

Las variantes cuadradas de 1024×1024 con **fondo opaco** (blanco y negro
respectivamente) que me pasaste junto con la transparente. El sitio no las usa
—ni la barra ni el favicon admiten ese recuadro—, quedan guardadas acá para
otros usos donde la transparencia no sirve: foto de perfil de LinkedIn,
GitHub, WhatsApp Business, ícono de una app, etc.

## apple-touch-icon.png

Ícono para "Agregar a inicio" y marcadores en iOS/Safari (180×180). Recortado
del mismo original que `logo-light.png`, pero con **fondo blanco opaco** en
vez de transparente — Apple no garantiza un buen resultado con transparencia
en este ícono puntual, así que ahí sí conviene forzar un fondo sólido. No
cambia con el tema del sitio: se usa fuera de la página, sin JavaScript
corriendo, así que queda fijo.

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
