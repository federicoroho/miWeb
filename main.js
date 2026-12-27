/* Comportamiento del sitio: idioma, tema, el hilo que recorre la página,
   el enredo de la portada, las placas de Perfil y el punto de la barra.
   Sin dependencias. */

(function () {
  "use strict";

  var root = document.documentElement;
  var DICT = window.DICT || {};
  var NARROW = 860; // mismo corte que el @media de styles.css
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  // Año actual en el footer
  $("#year").textContent = String(new Date().getFullYear());

  /* ── Placas en perspectiva ───────────────────────────────────────
     Una por área de Perfil, en el mismo orden que la lista: la última
     ("Base técnica") es la que sostiene a las demás.
     ─────────────────────────────────────────────────────────────── */

  var ART = [
    // Delivery: un cronograma
    '<path d="M-78-52H10M-40-18H52M-6 16H78M-62 50H24"/>',
    // Agilidad: un ciclo que vuelve a empezar
    '<path d="M-34-34a48 48 0 1 1-12 50M-34-34v-34M-34-34h-34"/><circle class="solid" r="11" cx="6"/>',
    // Stakeholders: un punto de contacto entre varios
    '<path d="M-56-50L0 0L58-44M0 0L-50 56M0 0L56 54"/><circle class="solid" r="19"/>' +
      '<circle class="solid" cx="-56" cy="-50" r="12"/><circle class="solid" cx="58" cy="-44" r="12"/>' +
      '<circle class="solid" cx="-50" cy="56" r="12"/><circle class="solid" cx="56" cy="54" r="12"/>',
    // Transformación: indicadores en alza
    '<path d="M-74 64H76"/><rect class="solid" x="-66" y="16" width="26" height="36" rx="4"/>' +
      '<rect class="solid" x="-24" y="-12" width="26" height="64" rx="4"/>' +
      '<rect class="solid" x="18" y="-56" width="26" height="108" rx="4"/>',
    // Base técnica: </>
    '<path d="M-26-44L-74 0L-26 44M26-44L74 0L26 44M10-62L-10 62"/>'
  ];
  var ISO = "matrix(.866 .5 -.866 .5 0 0)";

  function slab(cls, y) {
    return '<g transform="translate(0 ' + y + ')"><rect class="' + cls + '" transform="' + ISO +
      '" x="-116" y="-116" width="232" height="232" rx="26"/></g>';
  }

  $(".stack svg").innerHTML = ART.map(function (art, i) {
    // El espesor son varias copias apiladas; la tapa va al final
    var side = [18, 15, 12, 9, 6, 3].map(function (y) { return slab("plate-side", y); }).join("");
    return '<g class="plate" data-i="' + i + '">' + side + slab("plate-top", 0) +
      '<g class="plate-art" transform="' + ISO + '">' + art + "</g></g>";
  }).reverse().join(""); // se pinta de abajo hacia arriba

  var plates = $$(".plate");
  var entries = $$(".entry");
  var activeEntry = -1;

  function setActiveEntry(n) {
    if (n === activeEntry) return;
    activeEntry = n;
    plates.forEach(function (plate) {
      var i = Number(plate.dataset.i);
      // Las que están por encima de la activa se levantan y la dejan ver
      plate.style.transform = "translate(240px," + (130 + i * 46 + (i >= n ? 148 : 0)) + "px)";
      plate.classList.toggle("is-active", i === n);
    });
    entries.forEach(function (entry, i) { entry.classList.toggle("is-active", i === n); });
  }
  setActiveEntry(0);

  /* ── Cinta ───────────────────────────────────────────────────────
     Se duplica la lista para que el giro sea continuo. La copia no se
     anuncia a los lectores de pantalla.
     ─────────────────────────────────────────────────────────────── */

  var track = $(".ribbon-track");
  var copy = track.firstElementChild.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  track.appendChild(copy);
  track.classList.add("is-looped");

  /* ── Idioma ──────────────────────────────────────────────────────
     El contenido vive en i18n.js. Acá se vuelca al DOM, se guarda la
     preferencia y se actualizan los metadatos de la página.
     ─────────────────────────────────────────────────────────────── */

  var LOCALES = { es: "es_AR", en: "en_US" };
  var LANG_KEY = "lang";

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* modo privado */ }
  }
  function recall(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function setMetaTag(attr, name, value) {
    var el = document.head.querySelector("meta[" + attr + '="' + name + '"]');
    if (el) el.setAttribute("content", value);
  }

  /* Envuelve cada palabra en un <span>, tocando solo los nodos de texto para
     conservar el marcado interno. Corta en espacio común: \s incluiría el
     &nbsp; y rompería justo lo que ese espacio mantiene unido. */
  function splitWords(el, cls) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [], i = 0;
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/([ \t\r\n]+)/).forEach(function (part) {
        if (!part) return;
        if (/^[ \t\r\n]+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var span = document.createElement("span");
        if (cls) span.className = cls;
        span.style.setProperty("--i", i++);
        span.textContent = part;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  function applyLang(lang) {
    var d = DICT[lang];
    if (!d) return;

    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (key in d) el.innerHTML = d[key];
    });

    // Atributos traducibles: data-i18n-attr="alt:clave, aria-label:clave"
    $$("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var parts = pair.split(":");
        var key = (parts[1] || "").trim();
        if (key in d) el.setAttribute(parts[0].trim(), d[key]);
      });
    });

    root.lang = lang;
    document.title = d["meta.title"];
    setMetaTag("name", "description", d["meta.description"]);
    setMetaTag("property", "og:title", d["meta.title"]);
    setMetaTag("property", "og:description", d["meta.description"]);
    setMetaTag("property", "og:locale", LOCALES[lang] || lang);

    $$(".lang-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });

    if (!reduceMotion) {
      splitWords($(".hero-statement"), "w");
      $$(".lights").forEach(function (el) { splitWords(el); });
    }
    store(LANG_KEY, lang);
  }

  function initialLang() {
    var saved = recall(LANG_KEY);
    if (saved && DICT[saved]) return saved;
    return (navigator.language || "es").toLowerCase().indexOf("es") === 0 ? "es" : "en";
  }

  /* ── Tema ────────────────────────────────────────────────────────
     El oscuro es el predeterminado y vive en :root. Un script en el
     <head> aplica el guardado antes de pintar; acá se sincronizan el
     switch, el favicon, la barra del navegador y la persistencia.
     ─────────────────────────────────────────────────────────────── */

  var THEME_COLOR = { dark: "#121110", light: "#fcfaf7" };
  var themeBtn = $(".theme-toggle");
  var favicon = $("#favicon");
  var ink = {}; // colores que usa el canvas, que no entiende var()

  function applyTheme(theme) {
    root.dataset.theme = theme;
    setMetaTag("name", "theme-color", THEME_COLOR[theme]);
    if (favicon) favicon.href = "assets/logo-" + theme + ".png";

    // La etiqueta nombra la acción, no el estado: en oscuro ofrece pasar a claro
    var key = theme === "dark" ? "a11y.themeToLight" : "a11y.themeToDark";
    themeBtn.setAttribute("data-i18n-attr", "aria-label:" + key);
    var d = DICT[root.lang];
    if (d && key in d) themeBtn.setAttribute("aria-label", d[key]);

    var css = getComputedStyle(root);
    ink.accent = css.getPropertyValue("--accent-rgb").trim();
    ink.text = css.getPropertyValue("--text-rgb").trim();

    store("theme", theme);
    wake();
  }

  themeBtn.addEventListener("click", function () {
    var next = root.dataset.theme === "light" ? "dark" : "light";
    if (!document.startViewTransition || reduceMotion) { applyTheme(next); return; }

    // El tema nuevo se abre en círculo desde el centro del botón
    var box = themeBtn.getBoundingClientRect();
    var x = box.left + box.width / 2, y = box.top + box.height / 2;
    var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(function () { applyTheme(next); }).ready.then(function () {
      root.animate(
        { clipPath: ["circle(0 at " + x + "px " + y + "px)", "circle(" + r + "px at " + x + "px " + y + "px)"] },
        { duration: 750, easing: "cubic-bezier(.65,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () { /* transición interrumpida: el tema ya cambió */ });
  });

  /* ── El hilo ─────────────────────────────────────────────────────
     measure() lee dónde quedó cada cosa y arma el recorrido:
     portada → rodea el retrato → cruza a la izquierda → baja por el
     margen → entra en Contacto y dibuja el logo.
     ─────────────────────────────────────────────────────────────── */

  // El logo en un solo trazo, sin levantar el lápiz (coordenadas del PNG de 512)
  var LOGO = [[148, 160], [148, 396], [198, 424], [198, 258], [370, 150], [276, 92],
              [148, 160], [364, 268], [301, 310], [203, 260]];

  // Polilínea con las esquinas redondeadas, la misma geometría del logo
  function rounded(points, radius) {
    var d = "M" + points[0];
    for (var i = 1; i < points.length - 1; i++) {
      var a = points[i - 1], b = points[i], c = points[i + 1];
      var u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var k = Math.min(radius, u / 2, v / 2);
      if (!k) continue;
      d += "L" + [b[0] + (a[0] - b[0]) / u * k, b[1] + (a[1] - b[1]) / u * k] +
           "Q" + b + " " + [b[0] + (c[0] - b[0]) / v * k, b[1] + (c[1] - b[1]) / v * k];
    }
    return d + "L" + points[points.length - 1];
  }

  $(".wordmark .stroke").setAttribute("d", rounded(LOGO, 20));

  var guide = $(".thread-guide"), live = $(".thread-live");
  var tip = $(".thread-tip"), halo = $(".thread-halo");
  var signature = $(".signature .stroke");
  var contact = $("#contacto"), hero = $("#top"), canvas = $(".hero-canvas");

  var threadLen = 0, threadNow = null, threadMap = [];
  var signLen = 0, signNow = 0;
  var threadX = 0, axisY = 0; // dónde el enredo de la portada se vuelve hilo
  var KNOT = 0.68; // hasta dónde llega el enredo en reposo (0–1 de la portada): ahí nace el hilo
  var startX = 0, curveY = 0; // comienzo del hilo y altura de su primera curva

  function box(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
  }

  function measure() {
    var face = box($(".portrait")), profile = box($("#perfil"));
    var end = box(contact), top = box(hero);
    var rail = Math.max(9, box($("#perfil .wrap")).x - 24);
    var R = face.w / 2 + 15, cy = face.y + face.h / 2;

    threadX = face.x + face.w / 2 + R;
    var phone = innerWidth <= 600;
    // Al medio píxel: la línea de 3 px cae justa y no se nota la unión lienzo–SVG
    var startY = Math.floor(top.y + top.h * (phone ? 0.824 : 0.765)) + 0.5, crossY = profile.y + 10;

    // El enredo entra completo en la portada (en el celular, hasta donde empieza
    // "Sobre mí"), y el lienzo mide justo eso para arriba y para abajo: así
    // ninguna hebra queda cortada.
    var floor = phone ? box($("#sobre-mi .wrap")).y - 14 : top.y + top.h - 6;
    var reach = Math.floor(Math.min(285, floor - startY)) + 0.5;
    ampY = (reach - 3) / REACH;
    axisY = reach;
    canvas.style.top = startY - top.y - reach + "px";
    canvas.style.height = reach * 2 + "px";

    startX = heroX(KNOT);
    curveY = startY + 34;

    var d = rounded([[startX, startY], [threadX, startY], [threadX, cy]], 34) +
      "A" + R + "," + R + " 0 1 1 " + threadX + "," + (cy - 0.1) + // vuelta al retrato
      rounded([[threadX, cy], [threadX, crossY], [rail, crossY], [rail, end.y + 4]], 34).replace(/^M[^L]+/, "");
    guide.setAttribute("d", d);
    live.setAttribute("d", d);
    threadLen = live.getTotalLength();
    live.style.strokeDasharray = threadLen;

    // Tabla altura → longitud, para que la punta acompañe al scroll
    threadMap = [];
    for (var i = 0, low = 0; i <= 500; i++) {
      var len = threadLen * i / 500;
      low = Math.max(low, live.getPointAtLength(len).y);
      threadMap.push([low, len]);
    }

    // Contacto: el mismo hilo, ahora firmando
    var slot = box($(".signature-slot"));
    var k = slot.w / 232, ox = slot.x - end.x, oy = slot.y - end.y;
    var logo = LOGO.map(function (p) { return [ox + (p[0] - 142) * k, oy + (p[1] - 86) * k]; });
    var turnY = innerWidth <= NARROW ? oy - 6 : Math.max(24, oy * 0.45);
    signature.setAttribute("d", rounded(
      [[rail, 0], [rail, turnY], [logo[0][0], turnY]].concat(logo.slice(1)), 20 * k));
    signature.style.strokeWidth = Math.max(3, 8.4 * k);
    signLen = signature.getTotalLength();
    signature.style.strokeDasharray = signLen;

    sizeCanvas();
    wake();
  }

  /* ── Portada: del enredo a una sola línea ────────────────────────
     Cada hebra es una curva cuya amplitud cae a cero a medida que
     avanza. El scroll y el mouse la ordenan todavía más.
     ─────────────────────────────────────────────────────────────── */

  var ctx = canvas.getContext("2d"), cw = 0, ch = 0, ampY = 0;
  var REACH = 1.15 * 1.45; // lo máximo que se aleja una hebra del eje, en amplitudes
  var born = performance.now();
  var mouseX = -9999, mouseGoal = 0, mouseNow = 0;

  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    cw = canvas.clientWidth;
    ch = canvas.clientHeight;
    var w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    // Cambiar el tamaño borra el dibujo. En el celular la ventana cambia de alto
    // a cada rato (la barra del navegador se esconde y vuelve): si el lienzo mide
    // lo mismo no se toca, y si cambió se redibuja en el acto. Si no, parpadea.
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(w / cw, 0, 0, h / ch, 0, 0);
    if (ready) drawHero(performance.now());
  }

  // De 0–1 a píxeles: el enredo empieza fuera de la pantalla, a la izquierda
  function heroX(u) { return -120 + u * (threadX + 32); }

  var STRANDS = [];
  (function () {
    function rnd(i, n) { var v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }
    for (var i = 0; i < 22; i++) {
      STRANDS.push({
        a: rnd(i, 1) * 6.28, b: rnd(i, 2) * 6.28, c: rnd(i, 3) * 6.28,
        f: 7 + rnd(i, 4) * 9, g: 9 + rnd(i, 5) * 12,
        size: 0.55 + rnd(i, 6) * 0.6, speed: 0.12 + rnd(i, 7) * 0.2
      });
    }
  })();

  function drawHero(now) {
    ctx.clearRect(0, 0, cw, ch);
    var secs = reduceMotion ? 9 : (now - born) / 1000;
    var intro = smooth(0, 2.6, secs);
    var scrolled = clamp(window.scrollY / (hero.offsetHeight * 0.8), 0, 1); // no innerHeight: salta con la barra del celular
    var knot = 1.25 - (1.25 - KNOT) * intro - 0.5 * scrolled; // hasta dónde llega el enredo (0–1)
    var reach = clamp(knot, KNOT, 1), end = heroX(reach); // hasta dónde se dibuja
    var ampX = Math.min(cw * 0.12, 170);

    var stop = clamp(knot / reach, 0.12, 1);
    var paint = ctx.createLinearGradient(0, 0, end, 0);
    paint.addColorStop(0, "rgba(" + ink.text + ",.5)");
    paint.addColorStop(stop * 0.55, "rgba(" + ink.accent + ",.6)");
    paint.addColorStop(stop, "rgba(" + ink.accent + ",.95)");
    paint.addColorStop(1, "rgba(" + ink.accent + ",1)");
    ctx.strokeStyle = paint;
    ctx.lineJoin = "round";

    STRANDS.forEach(function (s, n) {
      ctx.lineWidth = n % 7 === 0 ? 2.6 : 1.15;
      ctx.beginPath();
      var px = 0, py = 0;
      for (var i = 0; i <= 200; i++) {
        var u = reach * i / 200, w = secs * s.speed, base = heroX(u);
        var A = 1 - smooth(knot * 0.18, knot, u);
        A *= A * 0.4 + 0.6;
        A *= 1 - 0.88 * mouseNow * Math.exp(-((base - mouseX) * (base - mouseX)) / 26000);
        var x = base + A * ampX * s.size * (Math.sin(u * s.f * 2.1 + s.a + w) + 0.5 * Math.sin(u * s.g * 2.6 + s.c - w * 1.3));
        var y = axisY + A * ampY * s.size * (Math.cos(u * s.g * 1.7 + s.b + w * 1.2) + 0.45 * Math.sin(u * s.f * 3.1 + s.a - w));
        // Curva por los puntos medios: sin quiebres entre un punto y el siguiente
        if (i) ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); else ctx.moveTo(x, y);
        px = x;
        py = y;
      }
      ctx.lineTo(px, py);
      ctx.stroke();
    });

    // La línea ya ordenada, hasta donde nace el hilo. Ahí se desvanece sobre la
    // guía, y apenas aparece el punto ese resto se retira: a su derecha no hay
    // naranja, la línea la va pintando él.
    var tail = 1 + Math.min(56, threadX - 40 - startX) * (1 - smooth(0, 14, window.scrollY));
    var fade = ctx.createLinearGradient(startX, 0, startX + tail, 0);
    fade.addColorStop(0, "rgba(" + ink.accent + "," + intro + ")");
    fade.addColorStop(1, "rgba(" + ink.accent + ",0)");
    ctx.lineWidth = 3;
    ctx.strokeStyle = fade;
    ctx.beginPath();
    ctx.moveTo(Math.min(startX, Math.max(0, heroX(knot))), axisY);
    ctx.lineTo(startX + tail, axisY);
    ctx.stroke();
  }

  hero.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return; // el dedo que hace scroll no es un mouse
    mouseX = e.clientX;
    mouseGoal = e.clientY > innerHeight * 0.42 ? 1 : 0.35;
  });
  hero.addEventListener("pointerleave", function () { mouseGoal = 0; });

  /* ── Punto de la barra ───────────────────────────────────────────
     Marca la última sección cuyo comienzo pasó el 34% de la pantalla.
     En la portada no hay ninguna activa y el punto se apaga.
     ─────────────────────────────────────────────────────────────── */

  var dot = $(".nav-dot");
  var navItems = $$(".nav a").map(function (link) {
    return { link: link, section: $(link.getAttribute("href")) };
  });

  function updateNav(atEnd) {
    var current = -1;
    navItems.forEach(function (item, i) {
      if (item.section.getBoundingClientRect().top <= innerHeight * 0.34) current = i;
    });
    if (atEnd) current = navItems.length - 1;

    navItems.forEach(function (item, i) {
      item.link.classList.toggle("is-current", i === current);
      if (i === current) item.link.setAttribute("aria-current", "true");
      else item.link.removeAttribute("aria-current");
    });
    dot.style.opacity = current < 0 ? 0 : 1;
    if (current >= 0) {
      var a = navItems[current].link;
      dot.style.transform = "translateX(" + (a.offsetLeft + a.offsetWidth / 2 - 2.5) + "px)";
    }
  }

  /* ── Bucle ───────────────────────────────────────────────────────
     Un solo requestAnimationFrame para todo. Se duerme cuando no queda
     nada por mover, y lo despiertan el scroll, el tema o un cambio de
     tamaño: con la página quieta no consume batería.
     ─────────────────────────────────────────────────────────────── */

  var frame = 0, last = 0, ready = false;

  function wake() {
    if (ready && !frame) frame = requestAnimationFrame(tick);
  }

  // Acerca un valor a su meta al mismo ritmo en pantallas de 60 y de 120 Hz
  function approach(value, goal, tau, dt, eps) {
    if (reduceMotion || Math.abs(goal - value) < eps) return goal;
    return value + (goal - value) * (1 - Math.exp(-dt / tau));
  }

  // Cuánto hilo hay dibujado cuando la punta está a esa altura de la página
  function lengthAt(height) {
    var len = 0;
    for (var i = 0; i < threadMap.length && threadMap[i][0] <= height; i++) len = threadMap[i][1];
    return len;
  }

  function tick(now) {
    frame = 0;
    var dt = Math.min(64, now - last || 16);
    last = now;
    var vh = innerHeight, y = window.scrollY;
    var atEnd = y + vh >= root.scrollHeight - 3;
    var heroOnScreen = canvas.getBoundingClientRect().bottom > 0;

    mouseNow = approach(mouseNow, mouseGoal, 270, dt, 0.002);
    if (heroOnScreen) drawHero(now);

    // Hilo: la punta va al 68% de la altura de la pantalla. Con el primer scroll
    // sale del enredo y va pintando la línea de la portada hasta alcanzar esa altura.
    var enter = Math.max(0, curveY - vh * 0.68) + 120;
    var goal = lengthAt(Math.max(y, enter) + vh * 0.68);
    if (y < enter) goal *= Math.pow(Math.max(0, y) / enter, 1.5);
    var contactBox = contact.getBoundingClientRect();
    if (reduceMotion || contactBox.top < vh * 0.5) goal = threadLen;
    threadNow = threadNow === null ? goal : approach(threadNow, goal, 188, dt, 0.4);
    live.style.strokeDashoffset = Math.max(0, threadLen - threadNow);
    var p = live.getPointAtLength(threadNow);
    var tipOn = threadNow < threadLen - 8 ? smooth(0, 16, y) : 0;
    [tip, halo].forEach(function (c) {
      c.setAttribute("cx", p.x);
      c.setAttribute("cy", p.y);
      c.style.opacity = tipOn;
    });

    // Firma: se completa siempre al llegar al final de la página
    var signGoal = atEnd ? 1 : clamp((vh - contactBox.top) / Math.min(contactBox.height, vh) * 1.15 - 0.2, 0, 1);
    if (reduceMotion) signGoal = 1;
    signNow = approach(signNow, signGoal, 270, dt, 0.001);
    signature.style.strokeDashoffset = signLen * (1 - signNow);

    // Placa del área que se está leyendo
    var line = vh * (innerWidth <= NARROW ? 0.62 : 0.55), active = 0;
    entries.forEach(function (entry, i) { if (entry.getBoundingClientRect().top < line) active = i; });
    setActiveEntry(active);

    // Párrafos que se encienden palabra por palabra
    if (!reduceMotion) {
      lights.forEach(function (el) {
        var r = el.getBoundingClientRect(), words = el.children;
        var k = clamp((vh * 0.86 - r.top) / (vh * 0.38 + r.height * 0.5), 0, 1);
        for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < k * words.length);
      });
    }

    updateNav(atEnd);

    var moving = threadNow !== goal || signNow !== signGoal || mouseNow !== mouseGoal;
    if (!reduceMotion && (heroOnScreen || moving)) wake();
  }

  var lights = $$(".lights");

  /* ── Mouse: insignia con volumen y botón magnético ───────────── */

  if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
    var card = $(".cert-featured"), badge = $(".cert-featured img"), btn = $(".btn");

    // La insignia mira al cursor. Se mide desde su propio centro (con el mouse
    // encima queda de frente) y gira sobre un solo eje, así no se tuerce.
    // Valores: inclinación en x e y (grados) y posición del resplandor (%).
    var REST = [0, 0, 18, 30], TILT = 13;
    var look = REST.slice(), lookGoal = REST, lookFrame = 0, lookLast = 0;

    function lookTick(now) {
      var dt = Math.min(64, now - lookLast || 16);
      lookLast = now;
      look = look.map(function (v, i) { return approach(v, lookGoal[i], 130, dt, 0.02); });
      var angle = Math.hypot(look[0], look[1]);
      badge.style.transform = angle
        ? "perspective(1000px) rotate3d(" + -look[1] / angle + "," + look[0] / angle + ",0," + angle + "deg)" : "";
      card.style.setProperty("--mx", look[2] + "%");
      card.style.setProperty("--my", look[3] + "%");
      lookFrame = look.some(function (v, i) { return v !== lookGoal[i]; }) ? requestAnimationFrame(lookTick) : 0;
    }
    function lookAt(goal) {
      lookGoal = goal;
      if (lookFrame) return;
      lookLast = performance.now();
      lookFrame = requestAnimationFrame(lookTick);
    }

    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect(), b = badge.getBoundingClientRect();
      var dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2;
      var k = TILT / (Math.hypot(dx, dy) + 160); // cerca responde más; lejos se va frenando
      lookAt([dx * k, dy * k, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]);
    });
    card.addEventListener("pointerleave", function () { lookAt(REST); });

    btn.addEventListener("pointermove", function (e) {
      var r = btn.getBoundingClientRect();
      btn.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * 0.18 + "px," +
        (e.clientY - r.top - r.height / 2) * 0.3 + "px)";
    });
    btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
  }

  /* ── Arranque ────────────────────────────────────────────────── */

  applyLang(initialLang());
  applyTheme(root.dataset.theme === "light" ? "light" : "dark");
  ready = true;
  measure();

  $$(".lang-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (btn.dataset.lang === root.lang) return;
      applyLang(btn.dataset.lang);
      measure(); // en otro idioma los textos ocupan otro lugar
    });
  });

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe($("#main"));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
})();
