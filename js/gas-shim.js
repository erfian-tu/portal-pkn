// Menggantikan google.script.run dengan fetch ke Apps Script Web App.
// Dengan begitu kode UI tetap sama: google.script.run.withSuccessHandler(...).namaFungsi(...)
(function () {
  var auth = null;

  function call(fn, args) {
    return fetch(window.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // hindari preflight CORS
      body: JSON.stringify({ fn: fn, args: args, auth: auth })
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan.');
        return j.result;
      });
  }

  function runner(onOk, onFail) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (f) { return runner(f, onFail); };
        if (name === 'withFailureHandler') return function (f) { return runner(onOk, f); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          call(name, args)
            .then(function (res) {
              if (name === 'verifyLogin' && res && res.success) {
                auth = { role: args[0], username: args[1], password: args[2] };
              }
              if (onOk) onOk(res);
            })
            .catch(function (err) {
              if (onFail) onFail(err); else console.error(err);
            });
        };
      }
    });
  }

  window.google = { script: { run: runner(null, null) } };
  window.apiLogout = function () { auth = null; };
})();
