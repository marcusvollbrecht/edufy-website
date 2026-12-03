/*
 * Edufy G-001 – Verhalten des gemeinsamen Headers (Markup: tools/shell-header.html, statisch in jeder Seite).
 * Wird synchron im <head> geladen: setzt die Darstellung (Hell/Dunkel/System) vor dem ersten Rendern,
 * alles andere nach DOMContentLoaded. Keine Inline-Handler, keine Regex, kein Template-Literal, keine Requests.
 *
 *  - Disclosure-Menüs (Knöpfe mit aria-expanded/aria-controls, KEIN role="menu"): Enter/Leertaste öffnet,
 *    Escape schließt und gibt den Fokus an den Knopf zurück, Klick außerhalb / Fokus verlässt → zu; nur eines offen.
 *  - Mobilmenü (< 72rem): ein Knopf „Menü“/„Schließen“, Escape schließt, Fokus zurück auf den Knopf.
 *  - Darstellung: localStorage „edufy-theme“ = light|dark, „Wie System“ = Eintrag gelöscht (try/catch:
 *    gesperrter Speicher → Einstellung gilt nur für diese Seite).
 *  - Suche: Link „berufe.html#q“ setzt den Fokus ins Suchfeld.
 *  - Browserleiste: <meta name="theme-color" data-ed-theme-color> (aus tools/shell-head.html) folgt dem Token
 *    --ed-theme-color. „Wie System“: beide Metas mit Medienabfrage (Hell/Dunkel); manuell: beide Metas auf den
 *    Wert des gewählten Modus. Keine Farbwerte im Skript – gelesen wird der berechnete Token.
 */
(function () {
  'use strict';
  var KEY = 'edufy-theme';
  var root = document.documentElement;

  function gespeichert() {
    var v = null;
    try { v = window.localStorage.getItem(KEY); } catch (e) { v = null; }
    return (v === 'light' || v === 'dark') ? v : 'system';
  }
  function themeFarbe() {
    var metas = document.querySelectorAll('meta[data-ed-theme-color]');
    if (!metas.length || !window.getComputedStyle) { return; }
    var manuell = root.hasAttribute('data-theme');
    var wert = manuell ? window.getComputedStyle(root).getPropertyValue('--ed-theme-color').trim() : '';
    for (var i = 0; i < metas.length; i++) {
      var m = metas[i];
      if (!m.hasAttribute('data-ed-system')) { m.setAttribute('data-ed-system', m.getAttribute('content') || ''); }
      m.setAttribute('content', (manuell && wert) ? wert : m.getAttribute('data-ed-system'));
    }
  }
  function anwenden(v) {
    if (v === 'light' || v === 'dark') { root.setAttribute('data-theme', v); } else { root.removeAttribute('data-theme'); }
    themeFarbe();
  }
  function speichern(v) {
    try {
      if (v === 'light' || v === 'dark') { window.localStorage.setItem(KEY, v); } else { window.localStorage.removeItem(KEY); }
    } catch (e) { /* Speicher gesperrt: gilt nur bis zum Seitenwechsel */ }
  }

  anwenden(gespeichert());
  root.classList.add('ed-js');

  function init() {
    var header = document.querySelector('[data-ed-header]');
    var jahr = document.querySelectorAll('[data-ed-year]');
    for (var j = 0; j < jahr.length; j++) { jahr[j].textContent = String(new Date().getFullYear()); }
    suchfeld();
    if (!header) { return; }

    var toggles = Array.prototype.slice.call(header.querySelectorAll('[data-ed-toggle]'));
    var menuBtn = header.querySelector('[data-ed-menu]');
    var menuLabel = header.querySelector('[data-ed-menu-label]');
    var mobil = window.matchMedia('(max-width: 71.99rem)');

    function panelVon(t) { return document.getElementById(t.getAttribute('aria-controls')); }
    function istOffen(t) { return t.getAttribute('aria-expanded') === 'true'; }
    function setzen(t, offen) {
      var p = panelVon(t);
      t.setAttribute('aria-expanded', offen ? 'true' : 'false');
      if (p) { p.hidden = !offen; }
    }
    function alleZu(ausser) {
      toggles.forEach(function (t) { if (t !== ausser && istOffen(t)) { setzen(t, false); } });
    }
    function menu(offen) {
      if (!menuBtn) { return; }
      menuBtn.setAttribute('aria-expanded', offen ? 'true' : 'false');
      if (offen) { header.setAttribute('data-menu-open', ''); } else { header.removeAttribute('data-menu-open'); alleZu(null); }
      if (menuLabel) { menuLabel.textContent = offen ? 'Schließen' : 'Menü'; }
    }

    toggles.forEach(function (t) {
      var item = t.parentElement;
      t.addEventListener('click', function () {
        var offen = !istOffen(t);
        alleZu(t);
        setzen(t, offen);
      });
      /* nur Desktop (schwebende Panels): mobil würde das Zuklappen beim Antippen eines anderen Knopfs
         die Liste verschieben, bevor der Klick ankommt – dort schließt erst das Öffnen eines anderen Panels */
      item.addEventListener('focusout', function (e) {
        if (!mobil.matches && istOffen(t) && e.relatedTarget && !item.contains(e.relatedTarget)) { setzen(t, false); }
      });
    });

    header.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') { return; }
      var offen = toggles.filter(istOffen)[0];
      if (offen) {
        setzen(offen, false);
        offen.focus();
        e.preventDefault();
      } else if (menuBtn && header.hasAttribute('data-menu-open')) {
        menu(false);
        menuBtn.focus();
        e.preventDefault();
      }
    });
    document.addEventListener('click', function (e) {
      if (!header.contains(e.target)) { alleZu(null); }
    });
    if (menuBtn) {
      menuBtn.addEventListener('click', function () { menu(!header.hasAttribute('data-menu-open')); });
      var wechsel = function () { if (!mobil.matches) { menu(false); } };
      if (mobil.addEventListener) { mobil.addEventListener('change', wechsel); } else if (mobil.addListener) { mobil.addListener(wechsel); }
    }

    /* Darstellung */
    var radios = Array.prototype.slice.call(header.querySelectorAll('input[name="ed-theme"]'));
    function radiosSetzen(v) { radios.forEach(function (r) { r.checked = r.value === v; }); }
    radiosSetzen(gespeichert());
    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        if (!r.checked) { return; }
        anwenden(r.value);
        speichern(r.value);
      });
    });
    window.addEventListener('storage', function (e) {
      if (e.key === KEY || e.key === null) { var v = gespeichert(); anwenden(v); radiosSetzen(v); }
    });
  }

  /* Suche: Ziel ist ein Suchfeld (input[type=search]) – beim Laden bzw. Klick auf derselben Seite fokussieren */
  function suchziel(id) {
    var el = id ? document.getElementById(id) : null;
    return (el && el.tagName === 'INPUT' && el.type === 'search') ? el : null;
  }
  function suchfeld() {
    var start = suchziel(window.location.hash.slice(1));
    if (start) { start.focus(); }
    var links = document.querySelectorAll('a[data-ed-search]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) {
        var a = e.currentTarget;
        if (a.pathname !== window.location.pathname) { return; }
        var ziel = suchziel(a.hash.slice(1));
        if (!ziel) { return; }
        e.preventDefault();
        ziel.focus();
        if (ziel.scrollIntoView) { ziel.scrollIntoView({ block: 'center' }); }
      });
    }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
