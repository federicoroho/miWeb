/* Interacciones mínimas: idioma, revelado al hacer scroll, borde del header,
   barra de progreso y año del footer. */

(function () {
  "use strict";

  // Año actual en el footer
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── Idioma ──────────────────────────────────────────────────────
     El contenido vive en i18n.js. Acá solo se vuelca al DOM, se guarda
     la preferencia y se actualizan los metadatos de la página.
     ─────────────────────────────────────────────────────────────── */

  var DICT = window.DICT || {};
  var LOCALES = { es: "es_AR", en: "en_US" };
  var STORAGE_KEY = "lang";

  function setMetaTag(attr, name, value) {
    var el = document.head.querySelector("meta[" + attr + '="' + name + '"]');
    if (el) el.setAttribute("content", value);
  }

  function applyLang(lang) {
    var d = DICT[lang];
    if (!d) return;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!(key in d)) return;
      el.innerHTML = d[key];
      // El texto se reemplazó: hay que volver a partirlo en palabras
      el.classList.remove("has-words");
      el.style.removeProperty("--step");
    });

    // Atributos traducibles: data-i18n-attr="alt:clave, aria-label:clave"
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var sep = pair.indexOf(":");
        if (sep < 0) return;
        var attr = pair.slice(0, sep).trim();
        var key = pair.slice(sep + 1).trim();
        if (key in d) el.setAttribute(attr, d[key]);
      });
    });

    document.documentElement.lang = lang;
    document.title = d["meta.title"];
    setMetaTag("name", "description", d["meta.description"]);
    setMetaTag("property", "og:title", d["meta.title"]);
    setMetaTag("property", "og:description", d["meta.description"]);
    setMetaTag("property", "og:locale", LOCALES[lang] || lang);

    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* modo privado */ }
  }

  function initialLang() {
    var saved;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* modo privado */ }
    if (saved && DICT[saved]) return saved;
    var nav = (navigator.language || "es").toLowerCase();
    return nav.indexOf("es") === 0 ? "es" : "en";
  }

  applyLang(initialLang());

  /* ── Tema ────────────────────────────────────────────────────────
     El oscuro es el predeterminado y vive en el CSS (:root), así que
     el sitio ya arranca oscuro. Un script en el <head> aplica el tema
     guardado antes de pintar; acá solo se sincronizan el switch, la
     barra del navegador y la persistencia.
     ─────────────────────────────────────────────────────────────── */

  var THEME_KEY = "theme";
  var THEME_COLOR = { dark: "#121110", light: "#fcfaf7" };
  var themeBtn = document.querySelector(".theme-toggle");
  var favicon = document.getElementById("favicon");

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    setMetaTag("name", "theme-color", THEME_COLOR[theme]);

    // El logo del navbar se resuelve solo por CSS (--logo-mark); el favicon
    // de la pestaña no es parte del DOM estilizable, así que a ese sí hay
    // que actualizarle el href a mano en cada cambio de tema.
    if (favicon) favicon.href = "assets/logo-" + theme + ".png";

    if (themeBtn) {
      // La etiqueta nombra la acción, no el estado: en oscuro ofrece pasar a claro
      var key = theme === "dark" ? "a11y.themeToLight" : "a11y.themeToDark";
      themeBtn.setAttribute("data-i18n-attr", "aria-label:" + key);
      var d = DICT[document.documentElement.lang];
      if (d && key in d) themeBtn.setAttribute("aria-label", d[key]);
    }

    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* modo privado */ }
  }

  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
    });
  }

  /* ── Revelado palabra por palabra ────────────────────────────────
     Cada palabra pasa a ser un <span class="w"> inline-block que entra
     desde abajo con un desfase progresivo. Se parten solo los nodos de
     texto, así que el marcado interno (<span class="accent">, <sup>,
     enlaces) queda intacto y conserva sus estilos.
     ─────────────────────────────────────────────────────────────── */

  var WORD_TARGETS = [
    ".hero-statement",
    ".col-label .index",
    ".col-label h2",
    ".lede",
    "#sobre-mi .col-body > p",
    ".entry-date",
    ".entry-title",
    ".entry-org",
    ".entry-desc",
    ".cert-list .cert-title",
    ".cert-list .cert-org",
    ".mailto"
  ].join(",");

  /* Al volverse inline-block, cada palabra crea un punto de corte de línea
     donde el texto original no lo tenía: la coma tras un <span>, el punto
     después de "PMP®". Se agrupan las piezas que en el original iban pegadas
     (sin espacio en medio) para que sigan viajando juntas. */
  function groupUnbreakable(parent) {
    var run = [];

    function flush() {
      if (run.length > 1) {
        var group = document.createElement("span");
        group.className = "w-group";
        parent.insertBefore(group, run[0]);
        run.forEach(function (node) { group.appendChild(node); });
      }
      run = [];
    }

    [].slice.call(parent.childNodes).forEach(function (node) {
      if (node.nodeType === 3 && /^[ \t\r\n]+$/.test(node.nodeValue)) {
        flush();          // hay espacio: acá sí se puede cortar
        return;
      }
      if (node.nodeType === 3 || node.nodeType === 1) {
        run.push(node);
        return;
      }
      flush();
    });

    flush();
  }

  function groupUnbreakableAll(root) {
    groupUnbreakable(root);
    root.querySelectorAll("*").forEach(function (el) {
      if (el.classList.contains("w") || el.classList.contains("w-group")) return;
      groupUnbreakable(el);
    });
  }

  function splitIntoWords(root) {
    // Ya está partido (p. ej. un bloque sin traducción tras cambiar de idioma)
    if (root.classList.contains("has-words")) return false;

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(function (node) {
      if (!node.nodeValue.trim()) return;
      var frag = document.createDocumentFragment();
      // Se corta solo en espacio normal: \s incluiría el &nbsp; (U+00A0) y
      // partirlo crearía justo el punto de quiebre que el nbsp debe evitar.
      node.nodeValue.split(/([ \t\r\n]+)/).forEach(function (part) {
        if (!part) return;
        if (/^[ \t\r\n]+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    });

    // Marcas sueltas (®, ™) que viven en su propio elemento y no en un nodo de texto
    root.querySelectorAll("sup, sub").forEach(function (el) {
      if (!el.querySelector(".w")) el.classList.add("w");
    });

    groupUnbreakableAll(root);

    var words = root.querySelectorAll(".w");
    if (!words.length) return false;

    // Escalón adaptativo: el bloque entero nunca tarda más de ~700ms en arrancar
    var step = Math.min(26, Math.max(8, Math.round(700 / words.length)));
    root.style.setProperty("--step", step + "ms");
    words.forEach(function (el, i) { el.style.setProperty("--i", i); });

    root.classList.add("has-words");
    // Si el bloque ya se fundía entero, se desactiva para no duplicar la animación
    var block = root.closest(".reveal");
    if (block) block.classList.add("reveal-off");
    return true;
  }

  var observer = null;

  function splitAll() {
    if (reduceMotion) return;
    document.querySelectorAll(WORD_TARGETS).forEach(function (el) {
      if (!splitIntoWords(el)) return;
      if (observer) observer.observe(el);
      else if (!("IntersectionObserver" in window)) el.classList.add("is-visible");
    });
  }

  var revealables = document.querySelectorAll(".reveal");

  // Revelado progresivo al entrar en viewport
  if (reduceMotion || !("IntersectionObserver" in window)) {
    splitAll();
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
    document.querySelectorAll(".has-words").forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });

    revealables.forEach(function (el) { observer.observe(el); });
    splitAll();
  }

  // Cambio de idioma: se vuelca el texto nuevo y se rearma el revelado.
  // Los bloques que ya estaban a la vista se muestran de una, sin volver
  // a esperar al observer.
  document.querySelectorAll(".lang-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var lang = btn.dataset.lang;
      if (document.documentElement.lang === lang) return;

      applyLang(lang);
      splitAll();

      document.querySelectorAll(".has-words").forEach(function (el) {
        var box = el.getBoundingClientRect();
        if (box.top < window.innerHeight && box.bottom > 0) {
          el.classList.add("is-visible");
          if (observer) observer.unobserve(el);
        }
      });
    });
  });

  // Hairline bajo el header una vez que la página se despega del tope
  var header = document.querySelector(".site-header");
  if (header) {
    var sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "position:absolute;top:0;height:1px;width:1px;";
    document.body.prepend(sentinel);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        header.classList.toggle("is-stuck", !entries[0].isIntersecting);
      }).observe(sentinel);
    }
  }

  // Si todavía no está la foto, se saca el <img> y queda el monograma
  // del CSS. Nunca se muestra el icono de imagen rota.
  var portrait = document.querySelector(".portrait img");
  if (portrait) {
    portrait.addEventListener("error", function () { portrait.remove(); });
  }

  /* ── Indicador de sección en la barra ────────────────────────────
     Un único punto que se desliza de un ítem a otro según la sección
     que estás mirando. Se ubica sobre .nav, que es position: relative.
     ─────────────────────────────────────────────────────────────── */

  var nav = document.querySelector(".nav");
  var navLinks = [], navDot = null, currentLink = null;

  if (nav) {
    navLinks = [].slice.call(nav.querySelectorAll('a[href^="#"]'))
      .map(function (link) {
        return { link: link, section: document.querySelector(link.getAttribute("href")) };
      })
      .filter(function (item) { return item.section; });

    if (navLinks.length) {
      navDot = document.createElement("span");
      navDot.className = "nav-dot";
      navDot.setAttribute("aria-hidden", "true");
      nav.appendChild(navDot);
    }
  }

  function activeIndex() {
    // Línea de referencia a un tercio de la pantalla: una sección cuenta
    // como "actual" cuando su comienzo ya pasó ese punto.
    // -1 significa "ninguna": estás en el hero y el punto no se muestra.
    var line = window.scrollY + window.innerHeight * 0.34;
    var index = -1;
    navLinks.forEach(function (item, i) {
      if (item.section.offsetTop <= line) index = i;
    });
    // Al final de la página gana siempre la última, aunque sea corta
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      index = navLinks.length - 1;
    }
    return index;
  }

  function clearCurrent() {
    if (!currentLink) return;
    currentLink.classList.remove("is-current");
    currentLink.removeAttribute("aria-current");
    currentLink = null;
  }

  function updateNavDot() {
    if (!navDot || !nav.offsetParent) return;   // oculto en móvil: no hay nada que medir

    var index = activeIndex();

    // En el hero no hay sección activa: el punto se apaga, pero conserva su
    // última posición para volver a aparecer en su lugar, sin saltos.
    if (index < 0) {
      navDot.classList.add("is-off");
      clearCurrent();
      return;
    }

    var item = navLinks[index];
    if (!item) return;

    navDot.classList.remove("is-off");

    var x = item.link.offsetLeft + item.link.offsetWidth / 2 - navDot.offsetWidth / 2;
    navDot.style.setProperty("--x", Math.round(x) + "px");
    navDot.classList.add("is-ready");

    if (currentLink !== item.link) {
      clearCurrent();
      item.link.classList.add("is-current");
      item.link.setAttribute("aria-current", "true");
      currentLink = item.link;
    }
  }

  // Barra de progreso de lectura
  var progress = document.querySelector(".progress");

  var ticking = false;
  function onScroll() {
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? window.scrollY / max : 0;
      progress.style.setProperty("--p", Math.min(1, Math.max(0, ratio)).toFixed(4));
    }
    updateNavDot();
    ticking = false;
  }

  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });

  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  // El texto de la barra cambia de ancho al cambiar de idioma: hay que
  // volver a medir dónde cae el punto.
  document.querySelectorAll(".lang-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      requestAnimationFrame(updateNavDot);
    });
  });
})();
