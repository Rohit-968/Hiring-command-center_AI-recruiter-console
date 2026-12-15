// Prints every figure used in the README and the case write-up, straight from the engine.
// Run: node scripts/report.js
const E = require('../docs/engine.js');
const s = E.build();
const P = E.pct;
const out = [];
out.push('SUMMARY ' + JSON.stringify(s.summary));
out.push('CHANNELS ' + Object.entries(s.channels).map(([k, v]) => `${k}: ${v.replies}/${v.sent} = ${P(v.rate)}%`).join(' | '));
s.briefs.forEach(b => out.push(`BRIEF ${b.role.id} ${b.role.title}: ${b.verdict.status} fits=${b.verdict.base.fits} steps=${b.verdict.base.steps.map(x => x.n).join('>')} options=${b.verdict.options.map(o => o.label + ':' + o.fits).join(' ; ')}`));
s.health.forEach(h => {
  const f = h.funnel;
  out.push(`HEALTH ${h.role.id} ${h.role.title}: ${h.status} | ${f.contacted} contacted, ${f.replied} replied, ${f.interested} interested, ${f.sentToFounder} sent, ${f.awaitingFounder} awaiting, ${f.founderYes}/${f.founderDecided} founder yes, ${f.interviewed} interviewed, ${f.offers} offers, ${f.accepted} accepted | worst=${h.worst && h.worst.label} ${h.worst && P(h.worst.rate)}% (${h.worst && h.worst.k}/${h.worst && h.worst.n}) | fee=${h.feeAtStake}L | open ${h.daysOpen}d idle ${h.idleDays}d`);
});
s.notice.forEach(n => out.push(`NOTICE ${n.c.name} (${n.role.title}) offer ₹${n.p.offerCtc}L notice ${n.c.notice}d join ${n.p.joinDate} risk ${n.risk.score} ${n.risk.band}: ${n.risk.points.map(x => x[1]).join('; ')}`));
s.today.forEach((t, i) => out.push(`TODAY ${i + 1}. [T${t.tier}] ${t.kind} - ${t.role} - ${t.who} - fee ${t.fee}L`));
const due = s.pipeline.filter(p => p.nextStep && p.nextStep.due <= E.AS_OF).length;
const awaiting = s.pipeline.filter(p => p.awaitingUs).length;
out.push(`FOLLOWUPS due=${due} awaitingUs=${awaiting}`);
console.log(out.join('\n'));
if (process.argv[2] === '--note') console.log('\n' + s.note);
