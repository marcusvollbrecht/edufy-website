/* Supabase-Stub für Playwright-Tests des Unternehmensbereichs.
   Zustand liegt in localStorage['__stub'] (nur Test), damit er Seitenwechsel übersteht. */
(function () {
  'use strict';
  var KEY = '__stub';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function S() { var s = load(); if (!s) { s = { users: [], session: null, confirm: true, companies: [], members: [], offers: [], schools: [], stats: {}, calls: [], clients: [], seq: 1 }; save(s); } return s; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function err(msg) { return { data: null, error: { message: msg } }; }
  function ok(data) { return { data: data, error: null }; }
  function sleep() { return new Promise(function (r) { setTimeout(r, 5); }); }
  function uid(s) { return 'id-' + (s.seq++); }
  function pilotLaeuft(c) { return c && c.status === 'pilot_aktiv' && (!c.pilot_ende || c.pilot_ende >= today()); }
  function myCompany(s) {
    if (!s.session) return null;
    var m = s.members.filter(function (x) { return x.user_id === s.session; })[0];
    if (!m) return null;
    return s.companies.filter(function (c) { return c.id === m.company_id; })[0] || null;
  }
  // U-009: Sichtbarkeit wie edufy_offer_aktuell (Termine → ein Termin ab heute; sonst Ende; sonst Beginn)
  function aktuell(o) {
    var t = o.termine || [];
    if (t.length) return t.some(function (d) { return d >= today(); });
    if (o.ende) return o.ende >= today();
    return !o.beginn || o.beginn >= today();
  }
  // U-009: CHECK-Regeln aus sql/unternehmen-u009.sql (Fehlermeldung wie Postgres)
  function u009Fehler(o) {
    var ps = o.typ === 'praktikum' || o.typ === 'schnuppertag';
    function c(n) { return 'new row for relation "offers" violates check constraint "' + n + '"'; }
    if (ps && (!o.angebotsart || !o.mindestalter)) return c('offers_jarbschg_pflicht_check');
    if (o.angebotsart === 'praktikum_freiwillig' && (o.mindestalter || 0) < 15) return c('offers_jarbschg_alter_check');
    if (o.ferien_moeglich && o.angebotsart !== 'informationsbesuch' && (o.mindestalter || 0) < 15) return c('offers_jarbschg_ferien_check');
    if (!ps && (o.angebotsart || o.ferien_moeglich || o.schulpraktikum_moeglich || (o.termine || []).length)) return c('offers_u009_nur_praktikum_check');
    if ((o.ende && (!o.beginn || o.ende < o.beginn)) || (o.ende && (o.termine || []).length) || (o.termine || []).length > 20) return c('offers_zeitraum_check');
    return '';
  }
  function userObj(u) { return u ? { id: u.id, email: u.email, user_metadata: u.user_metadata || {}, identities: [{ id: 'i' }] } : null; }

  var RPC = {
    register_company: function (s, p) {
      if (!s.session) return err('EDUFY:NICHT_ANGEMELDET');
      var m = s.members.filter(function (x) { return x.user_id === s.session; })[0];
      if (m) return ok({ status: 'bereits_registriert', company_id: m.company_id });
      var dup = s.companies.some(function (c) { return c.name.trim().toLowerCase() === String(p.p_name).trim().toLowerCase() && c.plz === p.p_plz; });
      if (dup) return err('EDUFY:FIRMA_BEREITS_REGISTRIERT');
      if (p.p_vertretung_bestaetigt !== true) return err('EDUFY:VERTRETUNG_FEHLT');
      var u = s.users.filter(function (x) { return x.id === s.session; })[0];
      var c = { id: uid(s), name: p.p_name, rechtsform: p.p_rechtsform, branche: p.p_branche, groesse: p.p_groesse, strasse: p.p_strasse,
        plz: p.p_plz, ort: p.p_ort, website: p.p_website, kurzbeschreibung: p.p_kurzbeschreibung, status: 'registriert', pilot_start: null, pilot_ende: null };
      s.companies.push(c);
      s.members.push({ user_id: s.session, company_id: c.id, rolle: 'admin', vorname: p.p_vorname, nachname: p.p_nachname, funktion: p.p_funktion, telefon: p.p_telefon, email: u.email });
      return ok({ status: 'angelegt', company_id: c.id });
    },
    get_my_company: function (s) {
      if (!s.session) return err('EDUFY:NICHT_ANGEMELDET');
      var c = myCompany(s);
      if (!c) return ok(null);
      var m = s.members.filter(function (x) { return x.user_id === s.session; })[0];
      return ok({ company: c, pilot_laeuft: pilotLaeuft(c), heute: today(), bewerbung_extern_erlaubt: s.extern !== false, aufrufe_max_pro_tag: 500,
        member: { vorname: m.vorname, nachname: m.nachname, funktion: m.funktion, email: m.email, telefon: m.telefon, rolle: m.rolle } });
    },
    list_partner_schools: function (s) {
      var c = myCompany(s);
      if (!c) return err('EDUFY:KEIN_UNTERNEHMEN');
      if (!pilotLaeuft(c)) return err('EDUFY:PILOT_NICHT_AKTIV');
      return ok(s.schools.map(function (x) { return { id: x.id, name: x.name, ort: x.ort }; }));
    },
    school_stats: function (s, p) {
      var c = myCompany(s);
      if (!c) return err('EDUFY:KEIN_UNTERNEHMEN');
      if (!pilotLaeuft(c)) return err('EDUFY:PILOT_NICHT_AKTIV');
      var st = s.stats[p.p_school_id];
      return st ? ok(st) : err('EDUFY:SCHULE_NICHT_VERFUEGBAR');
    },
    list_public_offers: function (s) {
      return ok(s.offers.filter(function (o) {
        var c = s.companies.filter(function (x) { return x.id === o.company_id; })[0];
        return o.veroeffentlicht && pilotLaeuft(c) && o.sichtbarkeit !== 'schulen' && (s.ohneU009 ? (!o.beginn || o.beginn >= today()) : aktuell(o));
      }).map(function (o) {
        var c = s.companies.filter(function (x) { return x.id === o.company_id; })[0];
        return { id: o.id, typ: o.typ, titel: o.titel, beschreibung: o.beschreibung, beruf_id: o.beruf_id, plz: o.plz, ort: o.ort, beginn: o.beginn,
          dauer: o.dauer, mindestalter: o.mindestalter, sichtbarkeit: o.sichtbarkeit, plz_bereiche: o.sichtbar_plz_bereiche, veroeffentlicht_am: o.veroeffentlicht_am,
          verguetung_euro_monat: o.verguetung_euro_monat || null, verguetung_text: o.verguetung_text || null,
          bewerbung_url: s.extern !== false ? (o.bewerbung_url || null) : null, bewerbung_hinweis: s.extern !== false ? (o.bewerbung_hinweis || null) : null,
          firma_name: c.name, firma_ort: c.ort, firma_branche: c.branche, firma_groesse: c.groesse, firma_website: c.website, firma_beschreibung: c.kurzbeschreibung };
      }).map(function (r, i, arr) {
        if (s.ohneU009) return r;
        var o = s.offers.filter(function (x) { return x.id === r.id; })[0];
        r.angebotsart = o.angebotsart || null; r.ende = o.ende || null;
        r.termine = (o.termine || []).filter(function (d) { return d >= today(); });
        r.plaetze = o.plaetze || null; r.stunden_pro_tag = o.stunden_pro_tag || null;
        r.ferien_moeglich = !!o.ferien_moeglich; r.schulpraktikum_moeglich = !!o.schulpraktikum_moeglich;
        return r;
      }));
    }
  };

  function zaehlen(s, p, art) {
    s.views = s.views || {};
    var o = s.offers.filter(function (x) { return x.id === p.p_offer_id; })[0];
    if (!o || !o.veroeffentlicht) return ok(null);
    var k = o.id + ':' + art; s.views[k] = (s.views[k] || 0) + 1; return ok(null);
  }
  RPC.offer_view = function (s, p) { return zaehlen(s, p, 'detail'); };
  RPC.offer_bewerbung_klick = function (s, p) { return zaehlen(s, p, 'bewerbung'); };
  RPC.offer_stats = function (s) {
    var c = myCompany(s);
    if (!s.session) return err('EDUFY:NICHT_ANGEMELDET');
    if (!c) return err('EDUFY:KEIN_UNTERNEHMEN');
    var v = s.views || {};
    return ok(s.offers.filter(function (o) { return o.company_id === c.id; }).map(function (o) {
      return { offer_id: o.id, aufrufe: v[o.id + ':detail'] || 0, bewerbung_klicks: v[o.id + ':bewerbung'] || 0 };
    }));
  };

  // U-008: Monatssummen je eigenem Angebot. Frühere Monate aus s.verlauf ([{offer_id, monat, aufrufe, bewerbung_klicks}]),
  // der laufende Monat aus den Zählern in s.views (wie offer_stats).
  RPC.offer_stats_monate = function (s) {
    var c = myCompany(s);
    if (!s.session) return err('EDUFY:NICHT_ANGEMELDET');
    if (!c) return err('EDUFY:KEIN_UNTERNEHMEN');
    var v = s.views || {}, monat = today().slice(0, 8) + '01';
    var eigene = s.offers.filter(function (o) { return o.company_id === c.id; }).map(function (o) { return o.id; });
    var rows = (s.verlauf || []).filter(function (r) { return eigene.indexOf(r.offer_id) !== -1; }).map(function (r) {
      return { offer_id: r.offer_id, monat: r.monat, aufrufe: r.aufrufe || 0, bewerbung_klicks: r.bewerbung_klicks || 0 };
    });
    eigene.forEach(function (id) {
      var a = v[id + ':detail'] || 0, k = v[id + ':bewerbung'] || 0;
      if (a || k) rows.push({ offer_id: id, monat: monat, aufrufe: a, bewerbung_klicks: k });
    });
    return ok(rows);
  };

  function Query(table, anon) {
    this.table = table; this.anon = anon; this.op = 'select'; this.filters = []; this.payload = null; this.single = false;
  }
  Query.prototype.select = function (cols) { this.cols = cols || ''; return this; };
  Query.prototype.order = function () { return this; };
  Query.prototype.eq = function (k, v) { this.filters.push([k, v]); return this; };
  Query.prototype.maybeSingle = function () { this.single = true; return this; };
  Query.prototype.insert = function (o) { this.op = 'insert'; this.payload = o; return this; };
  Query.prototype.update = function (o) { this.op = 'update'; this.payload = o; return this; };
  Query.prototype['delete'] = function () { this.op = 'delete'; return this; };
  Query.prototype.then = function (res, rej) { var self = this; return sleep().then(function () { return self.run(); }).then(res, rej); };
  Query.prototype.run = function () {
    var s = S();
    s.calls.push({ t: 'from', table: this.table, op: this.op, payload: this.payload, filters: this.filters });
    if (this.anon || !s.session) { save(s); return err('permission denied for table ' + this.table); }
    var c = myCompany(s);
    var rows, self = this;
    function match(r) { return self.filters.every(function (f) { return r[f[0]] === f[1]; }); }
    var out;
    if (this.table === 'offers') {
      var payloadU9 = this.payload && ('angebotsart' in this.payload || 'termine' in this.payload);
      if (s.ohneU009 && ((this.op === 'select' && String(this.cols).indexOf('angebotsart') !== -1) || payloadU9)) out = err('column offers.angebotsart does not exist');
      else if (this.op === 'select') out = ok(s.offers.filter(function (o) { return c && o.company_id === c.id; }).filter(match));
      else if (this.op === 'insert') {
        if (!c || (c.status !== 'registriert' && !pilotLaeuft(c))) out = err('new row violates row-level security policy for table "offers"');
        else if (this.payload.veroeffentlicht && !pilotLaeuft(c)) out = err('EDUFY:PILOT_NICHT_AKTIV');
        else if ('company_id' in this.payload) out = err('permission denied for table offers');
        else {
          var o = JSON.parse(JSON.stringify(this.payload));
          if (o.angebotsart === 'betriebspraktikum_schule') o.schulpraktikum_moeglich = true;
          if (o.termine && o.termine.length) o.beginn = o.termine.slice().sort()[0];
          var f9 = s.ohneU009 ? '' : u009Fehler(o);
          if (f9) { save(s); return err(f9); }
          o.id = uid(s); o.company_id = c.id; o.updated_at = new Date().toISOString(); o.veroeffentlicht_am = o.veroeffentlicht ? new Date().toISOString() : null;
          s.offers.push(o); out = ok(null);
        }
      } else if (this.op === 'update') {
        rows = s.offers.filter(function (o) { return c && o.company_id === c.id; }).filter(match);
        var f9u = '';
        if (!s.ohneU009) rows.forEach(function (o) { var m = JSON.parse(JSON.stringify(o)); Object.keys(self.payload).forEach(function (k) { m[k] = self.payload[k]; }); f9u = f9u || u009Fehler(m); });
        if (this.payload.veroeffentlicht && !pilotLaeuft(c)) out = err('EDUFY:PILOT_NICHT_AKTIV');
        else if (f9u) out = err(f9u);
        else { rows.forEach(function (o) { Object.keys(self.payload).forEach(function (k) { o[k] = self.payload[k]; }); o.veroeffentlicht_am = o.veroeffentlicht ? new Date().toISOString() : null; }); out = ok(null); }
      } else {
        s.offers = s.offers.filter(function (o) { return !(c && o.company_id === c.id && match(o)); }); out = ok(null);
      }
    } else if (this.table === 'companies' && this.op === 'update') {
      if ('status' in this.payload || 'pilot_ende' in this.payload) out = err('permission denied for table companies');
      else { if (c && match(c)) Object.keys(this.payload).forEach(function (k) { c[k] = self.payload[k]; }); out = ok(null); }
    } else if (this.table === 'company_members' && this.op === 'update') {
      if ('email' in this.payload) out = err('permission denied for table company_members');
      else { s.members.filter(match).forEach(function (m) { if (m.user_id === s.session) Object.keys(self.payload).forEach(function (k) { m[k] = self.payload[k]; }); }); out = ok(null); }
    } else out = err('stub: nicht unterstützt ' + this.table + ' ' + this.op);
    save(s);
    return out;
  };

  function createClient(url, key, opts) {
    var noSession = !!(opts && opts.auth && opts.auth.persistSession === false);
    var s0 = S(); s0.clients.push({ url: url, persistSession: noSession ? false : true }); save(s0);
    function cur() { var s = S(); return noSession ? null : s.users.filter(function (u) { return u.id === s.session; })[0] || null; }
    return {
      rpc: function (name, params) {
        return sleep().then(function () {
          var s = S();
          s.calls.push({ t: 'rpc', name: name, params: params || null, anon: noSession });
          var savedSession = s.session;
          if (noSession) s.session = null;
          var r = RPC[name] ? RPC[name](s, params || {}) : err('Could not find the function public.' + name);
          s.session = savedSession;
          save(s);
          return r;
        });
      },
      from: function (t) { return new Query(t, noSession); },
      auth: {
        signUp: function (a) {
          return sleep().then(function () {
            var s = S();
            s.calls.push({ t: 'signUp', email: a.email, options: a.options });
            if (s.users.some(function (u) { return u.email === a.email; })) { save(s); return err('User already registered'); }
            var u = { id: uid(s), email: a.email, password: a.password, confirmed: !s.confirm, user_metadata: JSON.parse(JSON.stringify((a.options && a.options.data) || {})) };
            s.users.push(u);
            if (!s.confirm) s.session = u.id;
            save(s);
            return ok({ user: userObj(u), session: s.confirm ? null : { user: userObj(u) } });
          });
        },
        getSession: function () {
          return sleep().then(function () { var u = cur(); return ok({ session: u ? { user: userObj(u) } : null }); });
        },
        signInWithPassword: function (a) {
          return sleep().then(function () {
            var s = S();
            var u = s.users.filter(function (x) { return x.email === a.email && x.password === a.password; })[0];
            if (!u) return err('Invalid login credentials');
            if (!u.confirmed) return err('Email not confirmed');
            s.session = u.id; save(s);
            return ok({ user: userObj(u), session: { user: userObj(u) } });
          });
        },
        updateUser: function (a) {
          return sleep().then(function () {
            var s = S();
            var u = s.users.filter(function (x) { return x.id === s.session; })[0];
            if (!u) return err('Auth session missing!');
            if (a.data) Object.keys(a.data).forEach(function (k) { if (a.data[k] === null) delete u.user_metadata[k]; else u.user_metadata[k] = a.data[k]; });
            if (a.password) u.password = a.password;
            save(s);
            return ok({ user: userObj(u) });
          });
        },
        signOut: function () { return sleep().then(function () { var s = S(); s.session = null; save(s); return { error: null }; }); },
        resend: function () { return sleep().then(function () { return ok({}); }); },
        resetPasswordForEmail: function () { return sleep().then(function () { return ok({}); }); }
      }
    };
  }
  window.supabase = { createClient: createClient };
})();
