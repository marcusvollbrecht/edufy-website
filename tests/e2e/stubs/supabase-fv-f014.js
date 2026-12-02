// Stub für supabase-js: Szenario in window.__STUB (per addInitScript), Aufrufe in window.__CALLS
(function () {
  window.__CALLS = [];
  function antwort(data, error) { return Promise.resolve({ data: data === undefined ? null : data, error: error || null }); }
  function cfg() { return window.__STUB || {}; }
  window.supabase = {
    createClient: function () {
      return {
        rpc: function (name, params) {
          window.__CALLS.push({ rpc: name, params: params });
          var h = (cfg().rpc || {})[name];
          if (typeof h === 'function') {
            try { var r = h(params); return antwort(r); } catch (e) { return antwort(null, { message: String(e.message || e) }); }
          }
          if (h !== undefined) return antwort(h);
          return antwort(null, { message: 'Could not find the function ' + name });
        },
        from: function (t) {
          var q = { update: function (v) { window.__CALLS.push({ from: t, update: v }); return q; }, eq: function () { return antwort(null); } };
          return q;
        },
        functions: {
          invoke: function (name, opts) {
            window.__CALLS.push({ invoke: name, body: opts && opts.body });
            var f = cfg().invoke;
            if (f === 'fehler') return Promise.resolve({ data: null, error: { message: 'x', context: { json: function () { return Promise.resolve({ error: 'EDUFY:MAIL_NICHT_KONFIGURIERT' }); } } } });
            return Promise.resolve({ data: { ok: true }, error: null });
          }
        },
        auth: {
          getSession: function () { var u = cfg().user; return antwort({ session: u ? { user: u } : null }); },
          getUser: function () { return antwort({ user: cfg().user || null }); },
          signInWithPassword: function () { return antwort({ user: cfg().user || { id: 'u1' }, session: {} }); },
          signUp: function (o) { window.__CALLS.push({ signUp: o }); return antwort({ user: { id: 'neu', identities: [{}] }, session: null }); },
          signOut: function () { return antwort(null); },
          resend: function () { return antwort(null); },
          onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
          exchangeCodeForSession: function () { return antwort(null); },
          verifyOtp: function () { return antwort(null); }
        }
      };
    }
  };
})();
