// Writes the sample dataset, the blank template and the data dictionary as JSON rows,
// which scripts/make_excel.py turns into formatted .xlsx files (and CSVs).
const fs = require('fs'), path = require('path');
const E = require('../docs/engine.js');
const out = path.join(__dirname, '..', 'build'); fs.mkdirSync(out, { recursive: true });
const ds = E.generate();
fs.writeFileSync(path.join(out, 'sample.json'), JSON.stringify(E.toSheets(ds)));
fs.writeFileSync(path.join(out, 'template.json'), JSON.stringify(E.templateSheets()));
fs.writeFileSync(path.join(out, 'dictionary.json'), JSON.stringify(E.dictionary()));
console.log('wrote build/*.json');
