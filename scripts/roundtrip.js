// Proves the Excel path is lossless: sample -> sheets -> back -> same numbers.
const E = require('../docs/engine.js');
const ds = E.generate();
const book = E.toSheets(ds);
const back = E.fromSheets(book, 'roundtrip.xlsx');
if (!back.dataset) { console.log(back.report); process.exit(1); }
const a = E.analyze(ds).summary, b = E.analyze(back.dataset).summary;
delete a.source; delete b.source;
const same = JSON.stringify(a) === JSON.stringify(b);
console.log(same ? 'OK: numbers identical after Excel round trip' : 'DIFF\n' + JSON.stringify(a) + '\n' + JSON.stringify(b));
console.log('warnings:', back.report.warnings);
process.exit(same ? 0 : 1);
