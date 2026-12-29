// Site de Kiwi.
//
// - Le bouton « Télécharger Kiwi » mène à l'APK arm64-v8a de la dernière
//   version publiée (presque tous les téléphones), sinon à l'APK universel.
//   Mêmes noms de fichiers que l'updater intégré
//   (lib/data/update/app_release.dart). Sans JavaScript, ou si l'API de
//   GitHub ne répond pas (aucune version publiée, limite de requêtes, hors
//   ligne), le bouton mène à la page de la dernière version.
// - « Télécharger pour la TV » (section « Kiwi sur la télé » et page /tv)
//   mène à l'APK armeabi-v7a : beaucoup de télés sont en ARM 32 bits, et
//   il s'installe aussi sur celles en 64 bits. Repli : l'APK universel.
//   Sans JavaScript, les liens visent déjà ces fichiers dans la dernière
//   version (adresses fixes …/releases/latest/download/…).
// - Kiwi pour Windows (section « Kiwi sur l'ordinateur ») : bouton vers
//   kiwi-windows-setup.exe, montré seulement si la dernière version l'a.
//   Ouverte depuis Windows, le bouton de l'accueil devient « Télécharger
//   pour Windows » quand cet installateur existe.
// - Kiwi pour Linux (même page) : liens vers kiwi-linux-amd64.deb et
//   kiwi-linux-x64.tar.gz (data-download-asset), montrés seulement si la
//   dernière version les a ; la phrase « seront publiés… » disparaît alors.
// - Ouverte depuis une télé (navigateur de la télé, appli Downloader), la
//   page mène ses boutons « Télécharger » vers l'installation sur la télé
//   (page /tele/).
// - « Quoi de neuf » reprend les notes de cette version (section du
//   CHANGELOG recopiée dans la Release) ; caché s'il n'y en a pas.
// - Carrousel des captures : flèches, points, capture du milieu en avant.
// - Navigation du bas (téléphone) : la section visible est mise en avant.
// - Langues : les pages traduites (/en/, /es/, /de/, tool/site_i18n.py)
//   chargent ce même script, qui prend ses textes dans TEXTS.

(function () {
  'use strict';

  // Dépôt public des APK (le code source est dans AdamSellin/Onde).
  var REPOSITORY = 'AdamSellin/kiwi-releases';
  var API = 'https://api.github.com/repos/' + REPOSITORY + '/releases/latest';
  var PREFERRED = ['app-arm64-v8a-release.apk', 'app-release.apk'];
  var TV_PREFERRED = ['app-armeabi-v7a-release.apk', 'app-release.apk'];
  var UNIVERSAL = 'app-release.apk';
  var WINDOWS_SETUP = 'kiwi-windows-setup.exe';
  var LINUX_DEB = 'kiwi-linux-amd64.deb';
  // Navigateurs des télés Android TV et Google TV (et de leurs boîtiers).
  var TV_AGENT = /Android ?TV|Google ?TV|GoogleTV|\bAFT\w+|BRAVIA|SMART-?TV|MiTV|\bTV Build|Leanback/i;
  // Ordinateur Windows : le bouton de l'accueil mène à Kiwi pour Windows.
  var ON_WINDOWS = /Windows NT/.test(navigator.userAgent || '');

  var $ = function (selector) { return document.querySelector(selector); };
  // Racine du site (là où est main.js) : la page principale, /android/,
  // /tele/, /ordinateur/ et /tv/ chargent le même script.
  var script = document.currentScript;
  var ROOT = script && script.src ? script.src.replace(/main\.js(\?.*)?$/, '') : '';

  // --- Langue de la page ---

  var TEXTS = {
    fr: {
      locale: 'fr-FR', mb: 'Mo',
      download: 'Télécharger Kiwi ', downloadTv: 'Télécharger pour la TV', downloadWindows: 'Télécharger pour Windows',
      apk: 'Fichier APK', phones: 'pour presque tous les téléphones Android.',
      tvs: 'pour presque toutes les télés Android TV et Google TV.',
      installer: 'Installateur', windows: 'Windows 10 et 11, 64 bits.',
      version: 'Version ', published: ', publiée le ',
      systems: 'Android 7.0 ou plus récent, Android TV', windowsShort: 'Windows 10 et 11',
    },
    en: {
      locale: 'en-GB', mb: 'MB',
      download: 'Download Kiwi ', downloadTv: 'Download for TV', downloadWindows: 'Download for Windows',
      apk: 'APK file', phones: 'for almost every Android phone.',
      tvs: 'for almost every Android TV and Google TV set.',
      installer: 'Installer', windows: 'Windows 10 and 11, 64-bit.',
      version: 'Version ', published: ', published on ',
      systems: 'Android 7.0 or later, Android TV', windowsShort: 'Windows 10 and 11',
    },
    es: {
      locale: 'es-ES', mb: 'MB',
      download: 'Descargar Kiwi ', downloadTv: 'Descargar para la tele', downloadWindows: 'Descargar para Windows',
      apk: 'Archivo APK', phones: 'para casi todos los teléfonos Android.',
      tvs: 'para casi todas las teles Android TV y Google TV.',
      installer: 'Instalador', windows: 'Windows 10 y 11, 64 bits.',
      version: 'Versión ', published: ', publicada el ',
      systems: 'Android 7.0 o posterior, Android TV', windowsShort: 'Windows 10 y 11',
    },
    de: {
      locale: 'de-DE', mb: 'MB',
      download: 'Kiwi laden: ', downloadTv: 'Für den Fernseher laden', downloadWindows: 'Für Windows laden',
      apk: 'APK-Datei', phones: 'für fast alle Android-Handys.',
      tvs: 'für fast alle Fernseher mit Android TV und Google TV.',
      installer: 'Installationsprogramm', windows: 'Windows 10 und 11, 64 Bit.',
      version: 'Version ', published: ', veröffentlicht am ',
      systems: 'Android 7.0 oder neuer, Android TV', windowsShort: 'Windows 10 und 11',
    },
  };
  var LANG = TEXTS[document.documentElement.lang] ? document.documentElement.lang : 'fr';
  var T = TEXTS[LANG];
  // Racine des pages dans cette langue (le français est à la racine du site).
  var HOME = ROOT + (LANG === 'fr' ? '' : LANG + '/');

  // Le menu des langues se ferme par un appui à côté ou par Échap.
  var langMenu = $('.lang');
  if (langMenu) {
    document.addEventListener('click', function (event) {
      if (!langMenu.contains(event.target)) langMenu.open = false;
    });
    langMenu.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !langMenu.open) return;
      langMenu.open = false;
      langMenu.querySelector('summary').focus();
    });
  }

  // --- Dernière version ---

  function findApk(release, names) {
    if (!Array.isArray(release.assets)) return null;
    for (var i = 0; i < names.length; i++) {
      for (var j = 0; j < release.assets.length; j++) {
        if (release.assets[j].name === names[i]) return release.assets[j];
      }
    }
    return null;
  }

  function megabytes(bytes) {
    return (bytes / 1048576).toLocaleString(T.locale, { maximumFractionDigits: 1 }) + ' ' + T.mb;
  }

  // Lignes « - … » des notes de version, avec le **gras** du CHANGELOG.
  // Le texte est inséré comme texte, jamais comme HTML.
  function showNews(release, version) {
    var section = $('[data-news]');
    var list = $('[data-news-list]');
    if (!section || !list || typeof release.body !== 'string') return;
    // Les notes de version sont écrites en français.
    if (LANG !== 'fr') list.lang = 'fr';
    var lines = release.body.split(/\r?\n/).filter(function (line) {
      return /^\s*[-*]\s+/.test(line);
    });
    if (!lines.length) return;
    lines.slice(0, 8).forEach(function (line) {
      var item = document.createElement('li');
      line.replace(/^\s*[-*]\s+/, '').split(/\*\*/).forEach(function (part, i) {
        if (!part) return;
        var node = i % 2 ? document.createElement('strong') : document.createTextNode(part);
        if (i % 2) node.textContent = part;
        item.appendChild(node);
      });
      list.appendChild(item);
    });
    var label = $('[data-news-version]');
    if (label) label.textContent = version;
    section.hidden = false;
  }

  function showRelease(release) {
    var version = String(release.tag_name || '').replace(/^v/, '');
    var apk = findApk(release, PREFERRED);
    var button = $('[data-download]');
    if (apk && button) {
      button.href = apk.browser_download_url;
      $('[data-download-label]').textContent = T.download + version;
      $('[data-download-status]').textContent =
        T.apk + ' · ' + megabytes(apk.size) + ' · ' + T.phones;
    }
    var tvApk = findApk(release, TV_PREFERRED);
    if (tvApk) {
      document.querySelectorAll('[data-download-tv]').forEach(function (link) {
        link.href = tvApk.browser_download_url;
      });
      document.querySelectorAll('[data-download-tv-status]').forEach(function (status) {
        status.textContent = 'Kiwi ' + version + ' · ' + T.apk + ' · ' + megabytes(tvApk.size) + ' · ' + T.tvs;
      });
    }
    var universal = findApk(release, [UNIVERSAL]);
    if (universal) {
      document.querySelectorAll('[data-download-universal]').forEach(function (link) {
        link.href = universal.browser_download_url;
        var size = link.querySelector('[data-size]');
        if (size) size.textContent = megabytes(universal.size);
      });
    }
    // Version Windows : le bouton n'apparaît que si la version a son
    // installateur ; sinon la phrase « sera publié… » reste.
    var windows = findApk(release, [WINDOWS_SETUP]);
    var windowsLink = $('[data-download-windows]');
    if (windows && windowsLink) {
      windowsLink.href = windows.browser_download_url;
      windowsLink.hidden = false;
      var windowsStatus = $('[data-windows-status]');
      if (windowsStatus) {
        windowsStatus.textContent = 'Kiwi ' + version + ' · ' + T.installer + ' · ' + megabytes(windows.size) + ' · ' + T.windows;
      }
      // Ouverte depuis Windows (pas depuis une télé), le bouton de l'accueil
      // propose l'installateur au lieu de l'APK.
      if (ON_WINDOWS && !TV_AGENT.test(navigator.userAgent || '')) {
        var heroLink = $('[data-download-hero]');
        var heroText = $('[data-download-hero-label]');
        if (heroLink) heroLink.href = windows.browser_download_url;
        if (heroText) heroText.textContent = T.downloadWindows;
        var topLink = $('[data-download-top]');
        if (topLink) topLink.setAttribute('href', HOME + 'ordinateur/');
      }
    }
    // Version Linux (essai) : chaque lien n'apparaît que si la version a ce paquet.
    document.querySelectorAll('[data-download-asset]').forEach(function (link) {
      var asset = findApk(release, [link.getAttribute('data-download-asset')]);
      if (!asset) return;
      link.href = asset.browser_download_url;
      var size = link.querySelector('[data-size]');
      if (size) size.textContent = megabytes(asset.size);
      link.hidden = false;
      var soon = $('[data-linux-soon]');
      if (soon) soon.hidden = true;
    });
    document.querySelectorAll('[data-version]').forEach(function (label) {
      label.textContent = T.version + version;
    });
    var linux = findApk(release, [LINUX_DEB]);
    var releaseLine = $('[data-release-line]');
    if (releaseLine && version) {
      var date = release.published_at ? new Date(release.published_at) : null;
      releaseLine.textContent = T.version + version +
        (date && !isNaN(date) ? T.published + date.toLocaleDateString(T.locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '') +
        ' · ' + T.systems +
        (windows ? ', ' + T.windowsShort : '') + (linux ? ', Linux' : '');
    }
    showNews(release, version);
  }

  // --- Page ouverte depuis une télé ---

  if (TV_AGENT.test(navigator.userAgent || '')) {
    document.documentElement.classList.add('on-tv');
    var heroLabel = $('[data-download-hero-label]');
    if (heroLabel) heroLabel.textContent = T.downloadTv;
    ['[data-download-hero]', '[data-download-top]'].forEach(function (selector) {
      var link = $(selector);
      if (link) link.setAttribute('href', HOME + 'tele/#installer-tv');
    });
  }

  // Page /tv : le premier bouton a le focus, la croix et OK suffisent.
  var first = $('[data-autofocus]');
  if (first) first.focus();

  if (window.fetch) {
    fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (response) {
        if (!response.ok) throw new Error('GitHub ' + response.status);
        return response.json();
      })
      .then(showRelease)
      .catch(function () { /* le lien vers la page des versions reste */ });
  }

  // --- Carrousel des captures ---

  var strip = $('[data-carousel]');
  if (strip) {
    var shots = Array.prototype.slice.call(strip.querySelectorAll('.shot'));
    var dotsBox = $('[data-carousel-dots]');
    var prev = $('[data-carousel-prev]');
    var next = $('[data-carousel-next]');
    var dots = shots.map(function () {
      var dot = document.createElement('span');
      if (dotsBox) dotsBox.appendChild(dot);
      return dot;
    });
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var currentIndex = function () {
      var middle = strip.scrollLeft + strip.clientWidth / 2;
      var best = 0;
      var bestDistance = Infinity;
      shots.forEach(function (shot, i) {
        var box = shot.parentElement;
        var distance = Math.abs(box.offsetLeft + box.offsetWidth / 2 - middle);
        if (distance < bestDistance) { bestDistance = distance; best = i; }
      });
      return best;
    };

    var update = function () {
      var current = currentIndex();
      var scrollable = strip.scrollWidth > strip.clientWidth + 4;
      shots.forEach(function (shot, i) {
        shot.classList.toggle('is-current', scrollable && i === current);
        dots[i].classList.toggle('is-current', i === current);
      });
      if (dotsBox) dotsBox.style.visibility = scrollable ? 'visible' : 'hidden';
      if (prev) prev.disabled = !scrollable || strip.scrollLeft <= 4;
      if (next) next.disabled = !scrollable || strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    };

    var goTo = function (index) {
      var box = shots[Math.max(0, Math.min(shots.length - 1, index))].parentElement;
      strip.scrollTo({
        left: box.offsetLeft + box.offsetWidth / 2 - strip.clientWidth / 2,
        behavior: reduced ? 'auto' : 'smooth',
      });
    };

    if (prev) prev.addEventListener('click', function () { goTo(currentIndex() - 1); });
    if (next) next.addEventListener('click', function () { goTo(currentIndex() + 1); });
    var pending = false;
    strip.addEventListener('scroll', function () {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function () { pending = false; update(); });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // --- Navigation du bas : section visible ---

  var links = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
  if (links.length && 'IntersectionObserver' in window) {
    var visible = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      var current = null;
      links.forEach(function (link) {
        if (!current && visible[link.getAttribute('data-nav')]) current = link;
      });
      if (current) {
        links.forEach(function (link) {
          link.classList.toggle('is-current', link === current);
          if (link === current) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }
    }, { rootMargin: '-45% 0px -45% 0px' });
    links.forEach(function (link) {
      var target = document.getElementById(link.getAttribute('data-nav'));
      if (target) observer.observe(target);
    });
  }
})();
