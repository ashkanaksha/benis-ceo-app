// Pulls marketing/branding content (SEG, CAMP, RM, BR, ROLES) from the strategy report sources into strategy_data.js
// Run: node build_strategy_data.js
const fs = require('fs'), path = require('path');
const B = path.join(__dirname, '..', 'benis vault', 'build');
const src = fs.readFileSync(path.join(B, 'strategy.js'), 'utf8') + '\n' + fs.readFileSync(path.join(B, 'strategy_ui.js'), 'utf8');
const grab = name => { const i = src.indexOf('const ' + name + '='); if (i < 0) throw name; let d = 0, j = src.indexOf('=', i) + 1;
  for (let k = j; k < src.length; k++) { const c = src[k]; if ('[{('.includes(c)) d++; else if (']})'.includes(c)) { d--; if (d === 0) return src.slice(j, k + 1); } } };
const scope = new Proxy({}, {has: (t, k) => typeof k === 'string' && !(k in globalThis), get: () => []});
const ev = s => Function('sc', 'with(sc){return (' + s + ')}')(scope); // unknown refs (product lists) become []
const out = {SEG: ev(grab('SEG')), CAMP: ev(grab('CAMP')).map(({pr, ...c}) => c), RM: ev(grab('RM')), BR: ev(grab('BR')), CARD: ev(grab('CARD'))};
fs.writeFileSync(path.join(__dirname, 'strategy_data.js'), 'window.STRAT=' + JSON.stringify(out) + ';');
console.log(Object.entries(out).map(([k, v]) => k + ':' + (v.length ?? Object.keys(v).length)).join(' '), JSON.stringify(out.CAMP[0]).slice(0, 600));
