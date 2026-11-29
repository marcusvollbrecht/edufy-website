/*
 * Edufy – gemeinsame Konto-API für die Inhaltsseiten (Aufgabe S-005)
 * =====================================================================
 * Einbinden NACH dem Supabase-Client:
 *   <script src="js/vendor/supabase-js-2.45.4.js"></script>
 *   <script src="js/supabase-config.js"></script>
 *   <script src="js/supabase-client.js"></script>
 *   <script src="js/schueler-konto.js"></script>
 *
 * window.edufyKonto = {
 *   ready: Promise<{ angemeldet: boolean, status?: string, vorname?: string }>
 *     angemeldet:true nur mit Session UND Schülerprofil.
 *     status: 'wartet_auf_eltern' | 'aktiv' | 'gesperrt'.
 *     Ohne Login, ohne Schülerprofil oder ohne Supabase-Konfiguration:
 *     { angemeldet: false } (ohne Konsolenfehler).
 *
 *   merken(typ, refId)      → Promise<{ ok: boolean, fehler?: string }>  (doppelt merken = ok)
 *   entfernen(typ, refId)   → Promise<{ ok: boolean, fehler?: string }>  (nicht vorhanden = ok)
 *   istGemerkt(typ, refId)  → Promise<boolean>                          (ohne Login: false)
 *   liste()                 → Promise<Array<{ typ, ref_id }>>           (ohne Login: [])
 *   planSpeichern({ titel, weg_id, auswahl, schritte })
 *                           → Promise<{ ok: boolean, id?: string, fehler?: string }>
 * }
 *
 * typ    ∈ 'beruf' | 'studium' | 'foerderung'
 * refId  = id aus data/berufe.json | data/studium.json | data/foerderungen.json
 *          (klein, Ziffern, Bindestrich; max. 100 Zeichen)
 * Plan:  titel    Text, wird auf 120 Zeichen gekürzt (Pflicht)
 *        weg_id   id aus data/bildungswege.json (Pflicht)
 *        auswahl  { schulform, klasse, bereich } – je Text (max. 80) oder null
 *        schritte [{ titel (max. 120, gekürzt), erledigt: boolean,
 *                    faellig_am: 'JJJJ-MM-TT' | null, notiz: Text ≤ 280 | '' }], max. 20
 *        Höchstens 3 Pläne je Konto; bearbeitet/gelöscht wird im Dashboard.
 *
 * Fehlercodes (fehler):
 *   NICHT_ANGEMELDET  kein Login, kein Schülerkonto oder Supabase nicht konfiguriert
 *   UNGUELTIG         typ/refId oder Plan-Daten ungültig
 *   LIMIT             Merkliste voll (200) bzw. schon 3 Pläne
 *   GESPERRT          Konto gesperrt
 *   NETZWERK          keine Verbindung
 *   FEHLER            sonstiger Fehler
 *
 * Alle Methoden lösen immer auf (kein reject). Die Merkliste wird nach dem
 * ersten Laden zwischengespeichert (nur im Speicher der Seite, kein Storage).
 * Datenschutz: Es werden nur typ und ref_id bzw. die Plan-Inhalte an Supabase
 * übertragen; keine Tracking- oder Analysefunktionen.
 */
(function () {
  'use strict';

  var TYPEN = { beruf: true, studium: true, foerderung: true };
  var REF_MUSTER = /^[a-z0-9][a-z0-9-]{0,99}$/;
  var WEG_MUSTER = /^[a-z0-9][a-z0-9-]{0,119}$/;
  var DATUM_MUSTER = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
  var MAX_SCHRITTE = 20;

  var db = (window.edufyDbReady && window.edufyDb) ? window.edufyDb : null;
  var zustand = { angemeldet: false, status: '' };
  var cache = null;      // Array<{typ, ref_id}> oder null (noch nicht geladen)
  var cacheLaden = null; // laufendes Laden

  function nichtAngemeldet() { return { ok: false, fehler: 'NICHT_ANGEMELDET' }; }

  function fehlerCode(err) {
    var code = String((err && err.code) || '');
    var text = String((err && (err.message || err.details)) || err || '').toLowerCase();
    if (text.indexOf('edufy:plan_limit') !== -1) return 'LIMIT';
    if (text.indexOf('failed to fetch') !== -1 || text.indexOf('network') !== -1 || text.indexOf('load failed') !== -1) return 'NETZWERK';
    if (code === '23514' || code === '22P02' || code === '23502') return 'UNGUELTIG';
    if (code === 'PGRST301' || text.indexOf('jwt') !== -1) return 'NICHT_ANGEMELDET';
    return 'FEHLER';
  }

  function typOk(typ, refId) {
    return typeof typ === 'string' && TYPEN[typ] === true &&
      typeof refId === 'string' && REF_MUSTER.test(refId);
  }

  // ---------- Anmeldestand ----------
  async function pruefen() {
    if (!db) return { angemeldet: false };
    try {
      var s = await db.auth.getSession();
      var session = s && s.data && s.data.session;
      if (!session || !session.user) return { angemeldet: false };
      var r = await db.from('student_profiles').select('vorname, status').eq('id', session.user.id).maybeSingle();
      if (r.error || !r.data) return { angemeldet: false };
      zustand.angemeldet = true;
      zustand.status = r.data.status;
      return { angemeldet: true, status: r.data.status, vorname: r.data.vorname };
    } catch (e) {
      return { angemeldet: false };
    }
  }
  var ready = pruefen();

  // ---------- Merkliste ----------
  async function ladeListe() {
    if (cache) return cache;
    if (cacheLaden) return cacheLaden;
    cacheLaden = (async function () {
      try {
        var r = await db.from('student_favorites').select('typ, ref_id').order('created_at', { ascending: false });
        if (r.error) return null;
        cache = (r.data || []).map(function (f) { return { typ: f.typ, ref_id: f.ref_id }; });
        return cache;
      } catch (e) {
        return null;
      } finally {
        cacheLaden = null;
      }
    })();
    return cacheLaden;
  }

  function imCache(typ, refId) {
    if (!cache) return false;
    for (var i = 0; i < cache.length; i++) {
      if (cache[i].typ === typ && cache[i].ref_id === refId) return true;
    }
    return false;
  }

  async function liste() {
    await ready;
    if (!zustand.angemeldet) return [];
    var l = await ladeListe();
    return (l || []).map(function (f) { return { typ: f.typ, ref_id: f.ref_id }; });
  }

  async function istGemerkt(typ, refId) {
    await ready;
    if (!zustand.angemeldet || !typOk(typ, refId)) return false;
    await ladeListe();
    return imCache(typ, refId);
  }

  async function merken(typ, refId) {
    await ready;
    if (!zustand.angemeldet) return nichtAngemeldet();
    if (!typOk(typ, refId)) return { ok: false, fehler: 'UNGUELTIG' };
    if (zustand.status === 'gesperrt') return { ok: false, fehler: 'GESPERRT' };
    try {
      var r = await db.from('student_favorites').insert({ typ: typ, ref_id: refId });
      if (r.error) {
        if (r.error.code === '23505') {
          // schon gemerkt
        } else if (r.error.code === '42501') {
          // RLS: Merkliste voll (200) oder Konto nicht nutzbar
          var l = await ladeListe();
          return { ok: false, fehler: (l && l.length >= 200) ? 'LIMIT' : 'GESPERRT' };
        } else {
          return { ok: false, fehler: fehlerCode(r.error) };
        }
      }
      if (cache && !imCache(typ, refId)) cache.unshift({ typ: typ, ref_id: refId });
      return { ok: true };
    } catch (e) {
      return { ok: false, fehler: fehlerCode(e) };
    }
  }

  async function entfernen(typ, refId) {
    await ready;
    if (!zustand.angemeldet) return nichtAngemeldet();
    if (!typOk(typ, refId)) return { ok: false, fehler: 'UNGUELTIG' };
    try {
      var r = await db.from('student_favorites').delete().eq('typ', typ).eq('ref_id', refId);
      if (r.error) return { ok: false, fehler: fehlerCode(r.error) };
      if (cache) cache = cache.filter(function (f) { return !(f.typ === typ && f.ref_id === refId); });
      return { ok: true };
    } catch (e) {
      return { ok: false, fehler: fehlerCode(e) };
    }
  }

  // ---------- Plan ----------
  function text(v, max) {
    if (v === null || v === undefined) return '';
    return String(v).trim().slice(0, max);
  }
  function optText(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v !== 'string' && typeof v !== 'number') return undefined;
    var s = String(v).trim();
    return s.length > 80 ? undefined : (s || null);
  }
  function datumOk(s) {
    if (!DATUM_MUSTER.test(s)) return false;
    var d = new Date(s + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }

  // Explizite Feldzuordnung (kein Spread) – liefert null bei ungültigen Daten
  function normalisierePlan(p) {
    if (!p || typeof p !== 'object') return null;
    var titel = text(p.titel, 120);
    var wegId = typeof p.weg_id === 'string' ? p.weg_id.trim() : '';
    if (!titel || !WEG_MUSTER.test(wegId)) return null;
    var a = (p.auswahl && typeof p.auswahl === 'object') ? p.auswahl : {};
    var auswahl = { schulform: optText(a.schulform), klasse: optText(a.klasse), bereich: optText(a.bereich) };
    if (auswahl.schulform === undefined || auswahl.klasse === undefined || auswahl.bereich === undefined) return null;
    var roh = Array.isArray(p.schritte) ? p.schritte : [];
    if (roh.length > MAX_SCHRITTE) return null;
    var schritte = [];
    for (var i = 0; i < roh.length; i++) {
      var s = roh[i] || {};
      var st = text(s.titel, 120);
      if (!st) return null;
      var faellig = (s.faellig_am === null || s.faellig_am === undefined || s.faellig_am === '') ? null : String(s.faellig_am);
      if (faellig !== null && !datumOk(faellig)) return null;
      var notiz = (s.notiz === null || s.notiz === undefined) ? '' : String(s.notiz);
      if (notiz.length > 280) return null;
      schritte.push({ titel: st, erledigt: s.erledigt === true, faellig_am: faellig, notiz: notiz });
    }
    return { titel: titel, weg_id: wegId, auswahl: auswahl, schritte: schritte };
  }

  async function planSpeichern(plan) {
    await ready;
    if (!zustand.angemeldet) return nichtAngemeldet();
    if (zustand.status === 'gesperrt') return { ok: false, fehler: 'GESPERRT' };
    var n = normalisierePlan(plan);
    if (!n) return { ok: false, fehler: 'UNGUELTIG' };
    try {
      var r = await db.from('student_plans')
        .insert({ titel: n.titel, weg_id: n.weg_id, auswahl: n.auswahl, schritte: n.schritte })
        .select('id').single();
      if (r.error) return { ok: false, fehler: fehlerCode(r.error) };
      return { ok: true, id: r.data && r.data.id };
    } catch (e) {
      return { ok: false, fehler: fehlerCode(e) };
    }
  }

  window.edufyKonto = {
    ready: ready,
    merken: merken,
    entfernen: entfernen,
    istGemerkt: istGemerkt,
    liste: liste,
    planSpeichern: planSpeichern
  };
})();
