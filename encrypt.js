// Encrypts the app's data (data.js, strategy_data.js, strategy.html) with the password into vault.js.
// Run after build_data.py / build_strategy_data.js:  node encrypt.js
// Password: first line of password.local.txt (never committed); created with a random one if missing. To change it, edit that file and run again.
// The plain files stay local (.gitignore); only vault.js is deployed.
const fs = require('fs'), path = require('path'), {webcrypto: C} = require('crypto');
const dir = __dirname, PF = path.join(dir, 'password.local.txt'), ITER = 600000;
if (!fs.existsSync(PF)) {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', ch = () => A[require('crypto').randomInt(A.length)];
  fs.writeFileSync(PF, [0, 1, 2, 3].map(() => ch() + ch() + ch() + ch()).join('-') + '\n');
  console.log('new password written to password.local.txt');
}
const pin = fs.readFileSync(PF, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)[0].trim().normalize('NFC').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); // same rule as index.html
if (pin.length < 12) { console.error('Password must be at least 12 characters.'); process.exit(1); }
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
(async () => {
  const w = {}; require('vm').runInNewContext(read('data.js') + '\n' + read('strategy_data.js'), {window: w});
  const v = require('./verify.js')(w.BENIS, w.STRAT, read('strategy.html'));
  if (v.bad.length) { console.error('DATA CHECK FAILED, vault not written:\n' + v.bad.join('\n')); process.exit(1); }
  console.log('data check ok:', v.n, 'comparisons');
  const payload = JSON.stringify({BENIS: w.BENIS, STRAT: w.STRAT, report: read('strategy.html')});
  const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
  const base = await C.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  const key = await C.subtle.deriveKey({name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt']);
  const ct = new Uint8Array(await C.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(payload)));
  const b64 = u => Buffer.from(u).toString('base64');
  fs.writeFileSync(path.join(dir, 'vault.js'), `window.VAULT={n:${ITER},s:"${b64(salt)}",i:"${b64(iv)}",c:"${b64(ct)}"};\nwindow.BENIS_LOGO=${JSON.stringify(w.BENIS_LOGO)};`);
  console.log('vault.js', Math.round(ct.length / 1024) + ' KB');
})();
