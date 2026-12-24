// Data gate: encrypt.js refuses to build vault.js if any of these totals disagree. Raw-Excel comparison: ../benis vault/build/audit.py
module.exports = (D, S, report) => {
  const bad = [], sum = a => a.reduce((x, y) => x + (y || 0), 0); let n = 0;
  const eq = (l, a, b, tol = 1) => { n++; if (!(Math.abs(a - b) <= tol)) bad.push(`${l}: ${a} != ${b}`); };
  D.units.forEach(u => { eq(u.n + ' months', u.m.length, D.months.length, 0); u.m.forEach((v, i) => { n++; if (!Number.isFinite(v) || v < 0) bad.push(`${u.n} month ${i}: ${v}`); }); });
  eq('unit names unique', new Set(D.units.map(u => u.n)).size, D.units.length, 0);
  eq('product codes unique', new Set(D.prods.map(p => p.c)).size, D.prods.length, 0);
  D.months.forEach((m, i) => { for (const k of ['k', 'c']) eq(`north ${m} ${k}`, sum(D.units.filter(u => D.hb.includes(u.n)).map(u => (k === 'k' ? u.m : u.c)[i])), D.hist['1405'][k][i]); });
  D.prods.forEach(p => { if (p.r) eq(p.n + ' discount %', (p.dc + p.dv + p.dg) / p.r * 100, p.disc, .11); n++; if (sum(p.m) > p.tot + 1) bad.push(p.n + ' months exceed total'); });
  for (const k in D.fam) { const L = D.prods.filter(p => p.f === k); eq(D.fam[k].n + ' cartons', sum(L.map(p => p.tot)), D.fam[k].tot, 3); eq(D.fam[k].n + ' SKUs', L.length, D.fam[k].sku, 0); }
  n++; if (sum(D.prods.map(p => p.tot)) > sum(D.units.map(u => sum(u.m)))) bad.push('products exceed company total');
  const src = report.slice(report.indexOf('const D=') + 8), R = JSON.parse(src.slice(0, src.search(/;\r?\n/)).trim());
  eq('report products', R.products.length, D.prods.length, 0);
  R.products.forEach(x => { const p = D.prods.find(p => String(p.c) === String(x.c)); if (!p) return bad.push('report product missing: ' + x.n); eq('report ' + x.n, x.tot, p.tot); if (p.disc != null) eq('report discount ' + x.n, x.disc, p.disc, .11); });
  return {n, bad};
};
