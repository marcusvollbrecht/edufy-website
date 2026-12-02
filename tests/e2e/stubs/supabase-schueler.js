// Supabase-Stub für die Schülerseiten (registrierung-schueler, dashboard-schueler, eltern-freigabe, js/schueler-konto.js).
// Ersetzt im Test js/vendor/supabase-js-2.45.4.js. Szenario in window.__STUB (per addInitScript):
//   session      { user: {...} } oder fehlt (nicht angemeldet)
//   signUpSession true → signUp liefert sofort eine Session (ohne E-Mail-Bestätigung)
//   userGone     true → auth.getUser liefert „User not found“ (Konto gelöscht)
//   rpc          { name: { data, error } | "JS-Funktionsrumpf mit params, liefert { data, error }" }
//   invoke       { data } | { errorCode: 'EDUFY:…' }
//   tables       { tabelle: [zeilen] } – einfache Tabellen mit RLS-Nachbildung (student_id/id = angemeldeter Nutzer)
// Aufrufe: window.__CALLS = [{ kind: 'rpc'|'invoke'|'auth'|'table', name, payload }], zusätzlich in
// sessionStorage '__CALLS' (bleibt über Weiterleitungen im selben Tab erhalten).
// Rekonstruiert in Q-001 (die ursprüngliche Datei im Scratchpad war überschrieben).
(function () {
  'use strict';
  var S = window.__STUB || {};
  var gespeichert = [];
  try { gespeichert = JSON.parse(sessionStorage.getItem('__CALLS') || '[]'); } catch (e) { gespeichert = []; }
  window.__CALLS = gespeichert;
  function rec(kind, name, payload) {
    var c = { kind: kind, name: name, payload: payload === undefined ? null : JSON.parse(JSON.stringify(payload)) };
    window.__CALLS.push(c);
    try { sessionStorage.setItem('__CALLS', JSON.stringify(window.__CALLS)); } catch (e) { /* egal */ }
  }
  function res(data, error) { return Promise.resolve({ data: data === undefined ? null : data, error: error || null }); }
  var session = S.session ? JSON.parse(JSON.stringify(S.session)) : null;
  var tables = JSON.parse(JSON.stringify(S.tables || {}));
  var seq = 1;
  function uid() { return session && session.user ? session.user.id : null; }

  // Sichtbarkeit wie RLS: nur eigene Zeilen
  function sichtbar(t, row) {
    var u = uid();
    if (!u) return false;
    if (t === 'student_profiles') return row.id === u;
    if ('student_id' in row) return row.student_id === u;
    return true;
  }
  function query(t) {
    var st = { op: 'select', filters: [], order: null, values: null, selectAfter: false, single: null };
    var q = {
      select: function () { if (st.op === 'select') st.op = 'select'; else st.selectAfter = true; return q; },
      insert: function (v) { st.op = 'insert'; st.values = v; return q; },
      update: function (v) { st.op = 'update'; st.values = v; return q; },
      delete: function () { st.op = 'delete'; return q; },
      eq: function (c, v) { st.filters.push([c, v]); return q; },
      order: function (c, o) { st.order = [c, !(o && o.ascending === false)]; return q; },
      maybeSingle: function () { st.single = 'maybe'; return q; },
      single: function () { st.single = 'one'; return q; },
      then: function (ok, fail) { return ausfuehren().then(ok, fail); }
    };
    function passt(row) { return sichtbar(t, row) && st.filters.every(function (f) { return row[f[0]] === f[1]; }); }
    function ausfuehren() {
      var rows = tables[t] || (tables[t] = []);
      rec('table', t + '.' + st.op, { payload: st.values, filter: st.filters });
      var out;
      if (st.op === 'select') {
        out = rows.filter(passt);
        if (st.order) {
          var c = st.order[0], asc = st.order[1];
          out = out.slice().sort(function (a, b) { var x = String(a[c]), y = String(b[c]); return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1); });
        }
      } else if (st.op === 'insert') {
        if (!uid()) return res(null, { code: '42501', message: 'new row violates row-level security policy' });
        var row = JSON.parse(JSON.stringify(st.values));
        row.student_id = uid();
        if (t === 'student_favorites' && rows.some(function (r) { return r.student_id === row.student_id && r.typ === row.typ && r.ref_id === row.ref_id; })) {
          return res(null, { code: '23505', message: 'duplicate key value violates unique constraint' });
        }
        if (t === 'student_plans' && rows.filter(function (r) { return r.student_id === row.student_id; }).length >= 3) {
          return res(null, { code: 'P0001', message: 'EDUFY:PLAN_LIMIT' });
        }
        row.id = row.id || ('neu-' + (seq++));
        row.created_at = row.created_at || new Date().toISOString();
        rows.push(row);
        out = [row];
      } else if (st.op === 'update') {
        out = rows.filter(passt);
        out.forEach(function (r) { for (var k in st.values) r[k] = JSON.parse(JSON.stringify(st.values[k])); });
        if (!st.selectAfter && !st.single) return res(null);
      } else if (st.op === 'delete') {
        out = rows.filter(passt);
        tables[t] = rows.filter(function (r) { return !passt(r); });
        if (!st.selectAfter && !st.single) return res(null);
      }
      if (st.single === 'maybe') return res(out[0] || null);
      if (st.single === 'one') return out.length === 1 ? res(out[0]) : res(null, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' });
      return res(out);
    }
    return q;
  }

  window.supabase = {
    createClient: function () {
      var listeners = [];
      return {
        rpc: function (name, params) {
          rec('rpc', name, params || {});
          var h = (S.rpc || {})[name];
          if (h === undefined) return res(null, { code: 'PGRST202', message: 'Could not find the function public.' + name });
          if (typeof h === 'string') {
            try { var r = new Function('params', h)(params || {}); return Promise.resolve({ data: r.data === undefined ? null : r.data, error: r.error || null }); }
            catch (e) { return res(null, { message: String(e && e.message || e) }); }
          }
          return Promise.resolve({ data: h.data === undefined ? null : h.data, error: h.error || null });
        },
        from: function (t) { return query(t); },
        functions: {
          invoke: function (name, opts) {
            rec('invoke', name, opts || {});
            var f = S.invoke || {};
            if (f.errorCode) {
              return res(null, { message: 'Edge Function returned a non-2xx status code',
                context: { status: 400, json: function () { return Promise.resolve({ error: f.errorCode }); } } });
            }
            return res(f.data !== undefined ? f.data : { ok: true });
          }
        },
        auth: {
          getSession: function () { return res({ session: session }); },
          getUser: function () {
            if (S.userGone) return res({ user: null }, { status: 403, message: 'User from sub claim in JWT does not exist' });
            return res({ user: session ? session.user : null });
          },
          signUp: function (arg) {
            rec('auth', 'signUp', arg);
            var user = { id: 'u1', email: arg && arg.email, identities: [{ id: 'i1' }], user_metadata: (arg && arg.options && arg.options.data) || {} };
            if (S.signUpSession) session = { user: user };
            return res({ user: user, session: S.signUpSession ? session : null });
          },
          signInWithPassword: function (arg) {
            rec('auth', 'signInWithPassword', { email: arg && arg.email });
            if (S.login && arg && S.login.email === arg.email && S.login.password === arg.password) {
              session = { user: S.login.user };
              listeners.forEach(function (l) { setTimeout(function () { l('SIGNED_IN', session); }, 0); });
              return res({ user: session.user, session: session });
            }
            return res({ user: null, session: null }, { status: 400, message: 'Invalid login credentials' });
          },
          signOut: function () { rec('auth', 'signOut', null); session = null; return res(null); },
          resend: function (arg) { rec('auth', 'resend', arg); return res({}); },
          resetPasswordForEmail: function (email) { rec('auth', 'resetPasswordForEmail', { email: email }); return res({}); },
          updateUser: function (arg) {
            rec('auth', 'updateUser', arg);
            if (session && arg && arg.data) {
              var m = session.user.user_metadata = session.user.user_metadata || {};
              for (var k in arg.data) m[k] = arg.data[k];
            }
            return res({ user: session ? session.user : null });
          },
          exchangeCodeForSession: function () { return res({ session: session }); },
          verifyOtp: function () { return res({ session: session }); },
          onAuthStateChange: function (cb) {
            listeners.push(cb);
            return { data: { subscription: { unsubscribe: function () { listeners = listeners.filter(function (l) { return l !== cb; }); } } } };
          }
        }
      };
    }
  };
})();
