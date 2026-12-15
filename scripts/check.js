// Checks that every number quoted in README.md and CASE.md is produced by the engine.
// Run: node scripts/check.js   (exits with code 1 on any mismatch)
const fs = require('fs');
const path = require('path');
const E = require('../docs/engine.js');
const s = E.build(), S = s.summary, P = E.pct;
const role = id => s.health.find(h => h.role.id === id);
const brief = id => s.briefs.find(b => b.role.id === id).verdict;
const ch = s.channels;

const facts = [
  ['pool', S.pool, 900],
  ['openings', S.openings, 6],
  ['roles', S.roles, 5],
  ['fee at stake (L)', S.feeAtStake, 16.4],
  ['contacted', S.contacted, 320],
  ['touches', S.messagesSent, 735],
  ['replied', S.replied, 142],
  ['reply rate %', P(S.replyRate), 44],
  ['email %', P(ch.Email.rate), 18],
  ['whatsapp %', P(ch.WhatsApp.rate), 24],
  ['call %', P(ch.Call.rate), 16],
  ['senior manager fits', brief('R2').base.fits, 0],
  ['senior manager best trade-off fits', brief('R2').options[0].fits, 7],
  ['data analyst reply k', role('R5').funnel.rates.reply.k, 17],
  ['data analyst reply n', role('R5').funnel.rates.reply.n, 70],
  ['data analyst reply %', P(role('R5').funnel.rates.reply.rate), 24],
  ['data analyst fits', brief('R5').base.fits, 3],
  ['data analyst +20% band fits', brief('R5').options.find(o => /band by 20%/.test(o.label)).fits, 16],
  ['strategy founder yes', role('R4').funnel.founderYes, 0],
  ['strategy sent', role('R4').funnel.founderDecided, 9],
  ['finance analyst awaiting', role('R3').funnel.awaitingFounder, 6],
  ['accepted', S.accepted, 2],
  ['fee on accepted (L)', S.feeOnAccepted, 4.8],
  ['top notice risk score', s.notice[0].risk.score, 55],
  ['top notice risk band', s.notice[0].risk.band, 'High'],
  ['today items', S.todayItems, 9],
  ['fee at risk (L)', S.feeAtRisk, 2.3],
  ['expected hires', S.expectedHires, 3.5],
  ['expected fee (L)', S.expectedFee, 9.2],
  ['finance analyst wait days', role('R3').waitDays, 5]
];

let bad = 0;
facts.forEach(([name, got, quoted]) => {
  if (got !== quoted) { bad++; console.log('MISMATCH ' + name + ': engine ' + got + ', docs quote ' + quoted); }
});
// every quoted value must also appear in the documents
const docs = ['README.md', 'CASE.md'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
['900', '320', '735', '142', '44%', '18%', '24%', '16%', '16.4L', '4.8L', '17 of 70', '(55)', '3.5 of 6', '9.2L', '2.3L'].forEach(t => {
  if (!docs.includes(t)) { bad++; console.log('NOT FOUND in docs: ' + t); }
});
console.log(bad ? bad + ' problem(s)' : 'OK: all ' + facts.length + ' figures match the engine');
process.exit(bad ? 1 : 0);
