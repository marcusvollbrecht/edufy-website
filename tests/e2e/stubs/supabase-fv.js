// Supabase-Stub für Playwright (ersetzt js/vendor/supabase-js-2.45.4.js im Test)
(function () {
  var S = window.__STUB || {};
  window.__calls = [];
  function log(kind, name, args) { window.__calls.push({ kind: kind, name: name, args: JSON.parse(JSON.stringify(args || null)) }); }
  function res(v) { return Promise.resolve(v); }
  function fnErr(code, status) {
    return { message: 'Edge Function returned a non-2xx status code', context: { status: status || 400, json: function () { return Promise.resolve({ error: code }); } } };
  }
  window.supabase = {
    createClient: function () {
      var session = S.session || null;
      return {
        auth: {
          getSession: function () { return res({ data: { session: session }, error: null }); },
          getUser: function () { return res({ data: { user: session ? session.user : null }, error: null }); },
          signInWithPassword: function (a) {
            log('auth', 'signInWithPassword', { email: a.email });
            if (S.login && S.login.email === a.email && S.login.password === a.password) {
              session = { user: S.login.user };
              return res({ data: { user: S.login.user, session: session }, error: null });
            }
            return res({ data: {}, error: { message: 'Invalid login credentials' } });
          },
          signUp: function (a) {
            log('auth', 'signUp', a);
            if (S.signUp) return res(S.signUp(a));
            return res({ data: { user: { id: 'neu', identities: [{}] }, session: null }, error: null });
          },
          signOut: function () { log('auth', 'signOut'); session = null; return res({ error: null }); },
          updateUser: function (a) { log('auth', 'updateUser', a); return res({ data: { user: session && session.user }, error: null }); },
          resend: function (a) { log('auth', 'resend', a); return res({ error: null }); },
          resetPasswordForEmail: function (e) { log('auth', 'reset', e); return res({ error: null }); },
          onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; }
        },
        rpc: function (name, params) {
          log('rpc', name, params);
          var h = (S.rpc || {})[name];
          if (!h) return res({ data: null, error: { message: 'Could not find the function ' + name } });
          var out = typeof h === 'function' ? h(params, window.__calls) : h;
          return res(out);
        },
        from: function (table) {
          var q = { table: table };
          var chain = {
            select: function (c) { q.select = c; return chain; },
            update: function (o) { q.update = o; return chain; },
            eq: function (k, v) { q.eq = [k, v]; if (q.update) { log('update', table, q); return res({ error: null }); } return chain; },
            maybeSingle: function () { log('select', table, q); var h = (S.from || {})[table]; return res(h ? (typeof h === 'function' ? h(q) : h) : { data: null, error: null }); }
          };
          return chain;
        },
        functions: {
          invoke: function (name, opts) {
            log('invoke', name, opts);
            var h = S.invoke;
            var out = h ? h(opts.body) : { ok: true };
            if (out && out.error) return res({ data: null, error: fnErr(out.error, out.status) });
            return res({ data: out, error: null });
          }
        }
      };
    }
  };
})();
