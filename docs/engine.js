/*
 * Hiring Command Center engine (v2).
 *
 * Two halves:
 *   1. generate()  builds the SYNTHETIC sample dataset from a fixed seed.
 *   2. analyze(ds) takes ANY dataset (the sample, or one loaded from your own
 *      Excel file) and computes every number the console shows.
 * Plus toSheets()/fromSheets(), which convert between a dataset and the
 * rows of an Excel workbook, with validation.
 *
 * The web page, the report script and the check script all load this file,
 * so the README and the case write-up can never quote a number the demo
 * does not compute.
 */
(function (root) {
  'use strict';

  var SEED = 2026;
  var SAMPLE_AS_OF = '2026-12-16';
  var FEE_RATE = 0.15;               // contingency fee: 15% of first-year CTC
  var JOIN_RATE = 0.85;              // accepted → actually joins (benchmark)
  var MIN_N = 8;                     // a stage is judged only once 8+ people reached it

  // Stage benchmarks (rough industry figures; reply = the 50% an outbound team aims for)
  var BENCH = { reply: 0.50, interest: 0.50, screen: 0.45, founderYes: 0.50, offer: 0.25, accept: 0.75 };
  var STAGE_LABEL = {
    reply: 'Contacted → replied', interest: 'Replied → interested',
    screen: 'Interested → sent to founder', founderYes: 'Founder reviewed → said yes',
    offer: 'Interviewed → offer', accept: 'Offer → accepted'
  };
  var STAGE_FIX = {
    reply: 'Messages are not landing. Check the pay band against the market, lead with the problem the hire will own, add a WhatsApp nudge on day 2 and a call on day 4.',
    interest: 'People reply but say no. Find the common reason (pay, location, company stage) and fix that line of the pitch or the brief.',
    screen: 'Sourcing is too loose. Tighten the must-haves in the search filters before contacting more people.',
    founderYes: 'The founder and we disagree on what "good" looks like. Walk through each rejection with the founder, ask the 4 intake questions, rewrite the brief and send 3 calibration profiles first.',
    offer: 'Interviews are not converting. Cut rounds, get feedback within 24 hours and put the hiring manager in round 1.',
    accept: 'Offers are being turned down. Ask the counteroffer question on the first call and check the offer against what the candidate said they need.'
  };

  // Pipeline stages. rank = how far along; lost stages record where they stopped.
  var STAGES = {
    'contacted': 0, 'replied': 1, 'interested': 2, 'screened': 3, 'awaiting founder': 4,
    'interview booked': 5, 'interviewing': 5, 'offer pending': 6, 'accepted': 7, 'joined': 8,
    'not interested': 1, 'screen fail': 2, 'founder no': 4, 'offer declined': 6, 'dropped': 7
  };
  var LOST = ['not interested', 'screen fail', 'founder no', 'offer declined', 'dropped'];
  var BOARD = [
    ['Contacted', ['contacted']], ['Replied', ['replied']], ['Interested', ['interested', 'screened']],
    ['With founder', ['awaiting founder']], ['Interviews', ['interview booked', 'interviewing']],
    ['Offer', ['offer pending']], ['Accepted', ['accepted', 'joined']], ['Closed', LOST]
  ];

  // ---------- small helpers ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function weighted(r, pairs) {
    var tot = 0, i; for (i = 0; i < pairs.length; i++) tot += pairs[i][1];
    var x = r() * tot;
    for (i = 0; i < pairs.length; i++) { x -= pairs[i][1]; if (x <= 0) return pairs[i][0]; }
    return pairs[pairs.length - 1][0];
  }
  function round1(x) { return Math.round(x * 10) / 10; }
  function pct(x) { return Math.round(x * 100); }
  var DAY = 86400000;
  function d(s) { return new Date(s + 'T00:00:00Z').getTime(); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function addDays(s, n) { return iso(d(s) + n * DAY); }
  function daysBetween(a, b) { return Math.round((d(b) - d(a)) / DAY); }
  function first(name) { var w = String(name).trim().split(/\s+/); return /^(dr|mr|mrs|ms|prof)\.?$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]; }

  // =====================================================================
  // 1. SYNTHETIC SAMPLE
  // =====================================================================
  var CLIENT = {
    name: 'Kestrel Credit',
    stage: 'Series A digital lender, about 60 people, Bengaluru',
    founder: 'Radhika Menon (co-founder & CEO)',
    model: 'Contingency: 15% of first-year CTC, paid only on a hire',
    ask: 'Build the first analytics, finance and strategy team before the next funding round: 6 hires across 5 roles.',
    account_manager: 'Rohit'
  };

  // generator-only knobs (in g) are not exported to the dataset
  var ROLES = [
    { id: 'R1', title: 'Business Analyst', openings: 2,
      years: [2, 4], band: [14, 20], city: 'Bengaluru', remote: false,
      must: ['SQL', 'Python', 'Dashboarding'], nice: ['Power BI', 'A/B testing'],
      domains: ['Lending', 'NBFC', 'Banking'], started: '2026-11-18',
      hard: 'building the weekly business review: one set of numbers the leadership team trusts, from raw tables to the dashboard.',
      g: { contactTop: 90, founderYes: 0.6 } },
    { id: 'R2', title: 'Senior Manager, Analytics', openings: 1,
      years: [8, 12], band: [30, 36], city: 'Bengaluru', remote: false,
      must: ['SQL', 'Dashboarding', 'Team leadership', 'Unicorn experience'], nice: ['Python', 'Stakeholder management'],
      domains: ['Lending', 'NBFC'], started: '2026-12-01',
      hard: 'owning analytics end to end before the next funding round, and hiring the team under you.',
      g: { contactTop: 20, founderYes: 0.5, offerCap: 0 } },
    { id: 'R3', title: 'Finance Analyst', openings: 1,
      years: [2, 5], band: [12, 18], city: 'Bengaluru', remote: false,
      must: ['Excel', 'Financial modelling', 'Budgeting'], nice: ['Power BI', 'SQL'],
      domains: ['Lending', 'Fintech', 'SaaS', 'Banking', 'NBFC'], started: '2026-11-20',
      hard: 'building the monthly plan-vs-actual model the founder takes to the board, from scratch.',
      g: { contactTop: 70, founderYes: 0.55, feedbackPending: true } },
    { id: 'R4', title: 'Strategy Analyst', openings: 1,
      years: [1, 3], band: [16, 22], city: 'Bengaluru', remote: false,
      must: ['Excel', 'SQL', 'Problem solving'], nice: ['Consulting', 'Financial modelling'],
      domains: ['Consulting', 'Fintech', 'Lending'], started: '2026-11-16',
      hard: 'working straight with the founder on pricing, new lending partners and the board deck.',
      g: { contactTop: 70, founderYes: 0 } },
    { id: 'R5', title: 'Data Analyst', openings: 1,
      years: [1, 3], band: [7, 9], city: 'Bengaluru', remote: false,
      must: ['SQL', 'Excel'], nice: ['Python', 'Statistics'],
      domains: ['Lending', 'NBFC', 'Banking', 'Fintech'], started: '2026-11-25',
      hard: 'turning messy operations data into the daily reports the team actually runs on.',
      g: { contactTop: 70, founderYes: 0.6 } }
  ];

  var FIRST = ['Aarav','Aditi','Akash','Ananya','Arjun','Avni','Bhavya','Chirag','Deepa','Dev','Divya','Farhan','Gauri','Harsh','Ishaan','Isha','Jai','Kabir','Kavya','Krish','Lakshmi','Manav','Meera','Mihir','Naina','Neel','Nikhil','Nisha','Omkar','Pooja','Pranav','Priya','Rahul','Riya','Rohan','Saanvi','Sahil','Sameer','Sana','Shreya','Siddharth','Sneha','Tanvi','Tarun','Uday','Vaibhav','Varun','Vidya','Yash','Zoya'];
  var LAST = ['Agarwal','Bhat','Chopra','Das','Desai','Fernandes','Gupta','Hegde','Iyer','Jain','Joshi','Kamath','Kapoor','Khan','Kulkarni','Menon','Mehta','Mishra','Nair','Pai','Patel','Pillai','Rao','Reddy','Saxena','Shah','Sharma','Shetty','Singh','Srinivasan','Thomas','Varma'];
  var CITIES = [['Bengaluru', 45], ['Mumbai', 20], ['Delhi NCR', 15], ['Hyderabad', 10], ['Pune', 10]];
  var FAMILY = {
    credit:   { w: 26, title: ['Business Analyst', 'Analyst', 'Senior Analyst'], years: [1, 7], base: 8, slope: 1.9,
                skills: [['SQL', .9], ['Python', .7], ['Dashboarding', .6], ['Excel', .8], ['Power BI', .35], ['A/B testing', .4]],
                domains: [['Lending', 30], ['NBFC', 25], ['Banking', 25], ['Fintech', 15], ['E-commerce', 5]] },
    risklead: { w: 8, title: ['Analytics Manager', 'Senior Manager, Analytics', 'Head of Analytics'], years: [5, 14], base: 10, slope: 2.2,
                skills: [['SQL', .85], ['Dashboarding', .8], ['Team leadership', .75], ['Python', .5], ['Stakeholder management', .5], ['Unicorn experience', .22]],
                domains: [['Banking', 35], ['NBFC', 30], ['Lending', 25], ['Fintech', 10]] },
    fpa:      { w: 20, title: ['Finance Analyst', 'FP&A Analyst', 'Business Finance Associate'], years: [1, 8], base: 7, slope: 1.6,
                skills: [['Excel', .95], ['Financial modelling', .75], ['Budgeting', .7], ['Power BI', .4], ['SQL', .3]],
                domains: [['SaaS', 25], ['Fintech', 20], ['Banking', 15], ['E-commerce', 20], ['Lending', 10], ['NBFC', 10]] },
    strategy: { w: 18, title: ['Business Analyst', 'Strategy Associate', 'Consulting Analyst'], years: [0, 5], base: 10, slope: 2.2,
                skills: [['Excel', .9], ['SQL', .55], ['Problem solving', .8], ['Consulting', .45], ['Financial modelling', .4], ['Power BI', .3]],
                domains: [['Consulting', 35], ['Fintech', 15], ['E-commerce', 25], ['SaaS', 15], ['Lending', 10]] },
    fraud:    { w: 16, title: ['Data Analyst', 'MIS Analyst', 'Operations Analyst'], years: [0, 6], base: 6.5, slope: 1.3,
                skills: [['SQL', .75], ['Excel', .9], ['Python', .3], ['Statistics', .45]],
                domains: [['Banking', 30], ['NBFC', 25], ['Lending', 20], ['Fintech', 15], ['E-commerce', 10]] },
    other:    { w: 12, title: ['Product Analyst', 'Reporting Analyst', 'Junior Data Scientist'], years: [0, 7], base: 7, slope: 1.6,
                skills: [['SQL', .8], ['Excel', .85], ['Python', .55], ['Power BI', .5]],
                domains: [['E-commerce', 35], ['SaaS', 30], ['Fintech', 20], ['Banking', 15]] }
  };
  var FAMILY_NAME = { credit: 'Business analytics', risklead: 'Analytics leadership', fpa: 'Finance', strategy: 'Strategy & consulting', fraud: 'Data & reporting', other: 'Product analytics' };

  function buildPool(r) {
    var fams = Object.keys(FAMILY).map(function (k) { return [k, FAMILY[k].w]; });
    var used = {}, pool = [];
    for (var i = 0; i < 900; i++) {
      var fk = weighted(r, fams), f = FAMILY[fk], name;
      do { name = pick(r, FIRST) + ' ' + pick(r, LAST); } while (used[name] && used[name]++ < 3);
      if (used[name]) name += ' ' + String.fromCharCode(65 + (used[name] % 26)) + '.';
      used[name] = (used[name] || 0) + 1;
      var years = f.years[0] + Math.floor(r() * (f.years[1] - f.years[0] + 1));
      var ctc = round1((f.base + f.slope * years) * (0.85 + r() * 0.3));
      var expect = round1(ctc * (1.2 + r() * 0.2));
      var skills = f.skills.filter(function (s) { return r() < s[1]; }).map(function (s) { return s[0]; });
      pool.push({
        id: 'C' + String(i + 1).padStart(3, '0'), name: name, family: FAMILY_NAME[fk], title: pick(r, f.title), years: years,
        ctc: ctc, expected: expect, city: weighted(r, CITIES), relocate: r() < 0.4,
        notice: weighted(r, [[30, 25], [60, 35], [90, 40]]), domain: weighted(r, f.domains), skills: skills,
        lastActive: Math.floor(r() * 60)
      });
    }
    return pool;
  }

  function generate() {
    var r = mulberry32(SEED), AS_OF = SAMPLE_AS_OF;
    var pool = buildPool(r), cands = [], events = [];
    ROLES.forEach(function (role) {
      var g = role.g;
      var ranked = pool.map(function (c) { return { c: c, s: scoreCandidate(c, role) }; })
        .sort(function (a, b) { return b.s.total - a.s.total; }).slice(0, g.contactTop);
      var openDays = daysBetween(role.started, AS_OF);
      ranked.forEach(function (x, idx) {
        var c = x.c, s = x.s;
        var contactDay = Math.min(openDays - 1, Math.floor(idx * openDays / g.contactTop));
        var p = { role: role.id, cand: c.id, stage: 'contacted', contacted: addDays(role.started, contactDay) };
        var payF = s.payGap > 0.05 ? 0.35 : 1;
        var steps = [['Email', 0, 0.24], ['WhatsApp', 2, 0.26], ['Call', 4, 0.22]], sent = 0;
        for (var i = 0; i < steps.length; i++) {
          var day = contactDay + steps[i][1];
          if (day >= openDays) break;                       // today's step is still to do
          events.push({ role: role.id, cand: c.id, date: addDays(role.started, day), type: 'sent', channel: steps[i][0] });
          sent++;
          if (r() < steps[i][2] * payF) {
            var rd = Math.min(openDays, day + Math.floor(r() * 2));
            p.channel = steps[i][0]; p.replied = addDays(role.started, rd); p.stage = 'replied';
            events.push({ role: role.id, cand: c.id, date: p.replied, type: 'reply', channel: steps[i][0] });
            break;
          }
        }
        if (p.stage === 'contacted' && sent < 3) p.nextStep = { channel: steps[sent][0], due: addDays(role.started, contactDay + steps[sent][1]) };
        if (p.stage === 'replied') {
          if (r() < 0.12 && daysBetween(p.replied, AS_OF) <= 3) { p.awaitingUs = true; cands.push(p); return; }
          if (r() < 0.55 * (s.payGap > 0 ? 0.7 : 1)) p.stage = 'interested';
          else { p.stage = 'not interested'; p.why = pick(r, ['Happy where they are', 'Pay below expectation', 'Not keen on a Series A', 'Location']); }
        }
        if (p.stage === 'interested') {
          var screenP = Math.min(0.85, 0.30 + (s.total - 60) / 80);
          if (r() < screenP) p.stage = 'screened'; else { p.stage = 'screen fail'; p.why = s.reasons[0]; }
        }
        cands.push(p);
      });
      var screened = cands.filter(function (p) { return p.role === role.id && p.stage === 'screened'; })
        .sort(function (a, b) { return a.replied < b.replied ? -1 : 1; });
      screened.forEach(function (p, i) {
        p.sentToFounder = addDays(p.replied, 3);
        if (d(p.sentToFounder) > d(AS_OF)) p.sentToFounder = AS_OF;
        if (g.feedbackPending && i >= screened.length - 6) { p.stage = 'awaiting founder'; p.sentToFounder = addDays(AS_OF, -5); return; }
        if (r() < g.founderYes) {
          p.interview = addDays(p.sentToFounder, 4 + Math.floor(r() * 6));
          if (d(p.interview) > d(AS_OF)) { p.stage = 'interview booked'; p.confirmed = r() < 0.6; return; }
          var po = r();
          if (po < 0.33) { p.stage = 'offer'; p.offerDate = addDays(p.interview, 3); }
          else if (po < 0.8) { p.stage = 'interviewing'; }
          else { p.stage = 'founder no'; p.why = 'After interview: ' + pick(r, ['wanted deeper modelling depth', 'culture / pace concern', 'chose another finalist']); }
        } else {
          p.stage = 'founder no';
          p.why = role.id === 'R4' ? pick(r, ['"Not sharp enough on structuring"', '"Too much MIS reporting, not strategy"', '"Not consulting-grade"', '"Can\'t see them in front of investors"']) :
            pick(r, ['Not enough fintech exposure', 'Too junior for the scope', 'Weak on SQL in the take-home']);
        }
      });
    });
    var byId = {}; pool.forEach(function (c) { byId[c.id] = c; });
    var made = {};
    cands.forEach(function (p) {
      if (p.stage !== 'offer') return;
      var c = byId[p.cand], role = ROLES.filter(function (x) { return x.id === p.role; })[0];
      made[role.id] = (made[role.id] || 0) + 1;
      if (made[role.id] > (role.g.offerCap === undefined ? role.openings : role.g.offerCap)) { p.stage = 'interviewing'; delete p.offerDate; return; }
      p.offerCtc = round1(Math.min(role.band[1], Math.max(role.band[0], c.expected)));
      if (d(p.offerDate) > d(AS_OF)) p.offerDate = AS_OF;
      if (r() < 0.8) {
        p.stage = 'accepted';
        p.accepted = addDays(p.offerDate, 2);
        if (d(p.accepted) > d(AS_OF)) p.accepted = AS_OF;
        p.joinDate = addDays(p.accepted, c.notice);
        var lc = addDays(AS_OF, -Math.floor(r() * 14));
        p.lastContact = d(lc) < d(p.accepted) ? p.accepted : lc;
        p.counteroffer = weighted(r, [['No', 55], ['Maybe', 30], ['Yes', 15]]);
        p.hmCall = r() < 0.5;
      } else { p.stage = 'offer pending'; p.question = 'Asked whether the joining bonus can cover a notice-period buyout'; }
    });
    return {
      source: 'sample', asOf: AS_OF, client: CLIENT,
      roles: ROLES.map(function (x) {
        return { id: x.id, title: x.title, openings: x.openings, years: x.years.slice(), band: x.band.slice(), city: x.city, remote: x.remote,
          must: x.must.slice(), nice: x.nice.slice(), domains: x.domains.slice(), started: x.started, hard: x.hard };
      }),
      candidates: pool, pipeline: cands, touches: events
    };
  }

  // =====================================================================
  // 2. ANALYSIS (works on any dataset)
  // =====================================================================
  var WEIGHTS = { must: 35, nice: 10, years: 20, pay: 15, location: 10, domain: 10 };
  var FINANCE = ['Lending', 'NBFC', 'Banking', 'Fintech'];
  function has(list, x) { x = String(x).toLowerCase(); return (list || []).some(function (y) { return String(y).toLowerCase() === x; }); }

  // score out of 100 (custom weights are rescaled so the total is still out of 100)
  function scoreCandidate(c, role, W) {
    W = W || WEIGHTS;
    var mustHit = role.must.filter(function (s) { return has(c.skills, s); });
    var niceHit = role.nice.filter(function (s) { return has(c.skills, s); });
    var parts = {};
    parts.must = role.must.length ? W.must * mustHit.length / role.must.length : W.must;
    parts.nice = role.nice.length ? W.nice * niceHit.length / role.nice.length : W.nice;
    var off = c.years < role.years[0] ? role.years[0] - c.years : (c.years > role.years[1] ? c.years - role.years[1] : 0);
    parts.years = Math.max(0, W.years * (1 - off / 4));
    var gap = (c.expected - role.band[1]) / role.band[1];
    parts.pay = gap <= 0 ? W.pay : Math.max(0, W.pay * (1 - gap / 0.3));
    parts.location = (role.remote || String(c.city).toLowerCase() === String(role.city).toLowerCase()) ? W.location : (c.relocate ? W.location * 0.7 : 0);
    parts.domain = has(role.domains, c.domain) ? W.domain : (has(FINANCE, c.domain) ? W.domain / 2 : 0);
    var total = 0, max = 0;
    for (var k in parts) { parts[k] = round1(parts[k]); total += parts[k]; max += W[k]; }
    var reasons = [];
    if (mustHit.length === role.must.length) reasons.push('has every must-have skill');
    else reasons.push('missing ' + role.must.filter(function (s) { return mustHit.indexOf(s) < 0; }).join(', '));
    reasons.push(off === 0 ? c.years + ' yrs, inside the ' + role.years[0] + '–' + role.years[1] + ' range' : c.years + ' yrs vs ' + role.years[0] + '–' + role.years[1] + ' asked');
    reasons.push(gap > 0 ? 'expects ₹' + c.expected + 'L, ' + pct(gap) + '% above the band' : 'expects ₹' + c.expected + 'L, inside the band');
    if (parts.location < W.location) reasons.push(c.relocate ? 'in ' + c.city + ', open to relocate' : 'in ' + c.city + ', not relocating');
    return { total: max ? Math.round(100 * total / max) : 0, parts: parts, mustHit: mustHit, niceHit: niceHit, reasons: reasons, payGap: gap };
  }

  function briefCheck(pool, role, opts) {
    opts = opts || {};
    var yMin = role.years[0] - (opts.yearsDown || 0);
    var bandMax = role.band[1] * (1 + (opts.bandUp || 0));
    var must = opts.dropMust ? role.must.filter(function (s) { return s !== opts.dropMust; }) : role.must;
    var steps = [{ label: 'Whole pool', n: pool.length }];
    var left = pool.filter(function (c) { return must.every(function (s) { return has(c.skills, s); }); });
    steps.push({ label: 'Has all must-haves' + (must.length ? ' (' + must.join(', ') + ')' : ''), n: left.length });
    left = left.filter(function (c) { return c.years >= yMin; });
    steps.push({ label: yMin + '+ years', n: left.length });
    left = left.filter(function (c) { return c.expected <= bandMax; });
    steps.push({ label: 'Expects ≤ ₹' + round1(bandMax) + 'L', n: left.length });
    left = left.filter(function (c) { return opts.remote || role.remote || String(c.city).toLowerCase() === String(role.city).toLowerCase() || c.relocate; });
    steps.push({ label: (opts.remote || role.remote) ? 'Any city (remote / hybrid)' : 'In ' + role.city + ' or will relocate', n: left.length });
    var worst = null;
    for (var i = 1; i < steps.length; i++) {
      steps[i].cut = steps[i - 1].n ? 1 - steps[i].n / steps[i - 1].n : 0;
      if (i > 1 && (!worst || steps[i].cut > worst.cut)) worst = steps[i];
    }
    return { steps: steps, fits: left.length, perOpening: round1(left.length / Math.max(1, role.openings)), worst: worst, people: left };
  }

  function briefVerdict(pool, role) {
    var base = briefCheck(pool, role);
    var options = [{ label: 'Raise the top of the band by 20%', opts: { bandUp: 0.2 } }];
    if (!role.remote) options.push({ label: 'Allow hybrid / remote', opts: { remote: true } });
    if (role.years[0] >= 4) options.push({ label: 'Ask for ' + (role.years[0] - 3) + '+ years, judged on outcomes', opts: { yearsDown: 3 } });
    if (role.must.length > 3) {
      var last = role.must[role.must.length - 1];
      options.push({ label: 'Drop "' + last + '" as a must-have', opts: { dropMust: last } });
      if (role.years[0] >= 4) options.push({ label: (role.years[0] - 3) + '+ years judged on outcomes, and drop "' + last + '"', opts: { yearsDown: 3, dropMust: last } });
    }
    options.forEach(function (o) { o.fits = briefCheck(pool, role, o.opts).fits; });
    options.sort(function (a, b) { return b.fits - a.fits; });
    var status = base.fits >= 15 * role.openings ? 'green' : base.fits >= 5 * role.openings ? 'amber' : 'red';
    return { base: base, options: options, status: status };
  }

  // what each pipeline row has reached, from its stage and dates
  function reached(p, asOf) {
    var rk = STAGES[p.stage] === undefined ? 0 : STAGES[p.stage], lost = LOST.indexOf(p.stage) >= 0;
    var hadInterview = !!(p.interview && d(p.interview) <= d(asOf));
    var x = {};
    x.replied = !!p.replied || rk >= 1;
    x.answered = x.replied && !p.awaitingUs;
    x.interested = rk >= 2 || (lost && p.stage !== 'not interested');
    x.sent = !!p.sentToFounder || (rk >= 4 && p.stage !== 'screen fail');
    x.decided = x.sent && p.stage !== 'awaiting founder' && p.stage !== 'screened';
    x.founderYes = (rk >= 5 && p.stage !== 'founder no') || (p.stage === 'founder no' && !!p.interview);
    x.interviewed = (x.founderYes && hadInterview && p.stage !== 'interview booked') || rk >= 6;
    x.offer = rk >= 6;
    x.accepted = rk >= 7 && p.stage !== 'offer declined';
    return x;
  }

  function funnel(pipe, asOf) {
    var f = { contacted: pipe.length, replied: 0, answered: 0, interested: 0, sentToFounder: 0, founderDecided: 0, founderYes: 0, interviewed: 0, offers: 0, accepted: 0, awaitingFounder: 0 };
    pipe.forEach(function (p) {
      var x = reached(p, asOf);
      if (x.replied) f.replied++; if (x.answered) f.answered++; if (x.interested) f.interested++;
      if (x.sent) f.sentToFounder++; if (x.decided) f.founderDecided++; if (x.founderYes) f.founderYes++;
      if (x.interviewed) f.interviewed++; if (x.offer) f.offers++; if (x.accepted) f.accepted++;
      if (p.stage === 'awaiting founder') f.awaitingFounder++;
    });
    f.rates = {
      reply: { n: f.contacted, k: f.replied }, interest: { n: f.answered, k: f.interested },
      screen: { n: f.interested, k: f.sentToFounder }, founderYes: { n: f.founderDecided, k: f.founderYes },
      offer: { n: f.interviewed, k: f.offers }, accept: { n: f.offers, k: f.accepted }
    };
    Object.keys(f.rates).forEach(function (k) { var x = f.rates[k]; x.rate = x.n ? x.k / x.n : null; x.vsBench = x.n ? x.rate / BENCH[k] : null; });
    return f;
  }

  function searchHealth(role, pipe, asOf) {
    var f = funnel(pipe, asOf), worst = null;
    Object.keys(BENCH).forEach(function (k) {
      var x = f.rates[k];
      if (x.n >= MIN_N && (!worst || x.vsBench < worst.vsBench)) worst = { stage: k, label: STAGE_LABEL[k], rate: x.rate, bench: BENCH[k], vsBench: x.vsBench, n: x.n, k: x.k };
    });
    var status = 'green', why = pipe.length ? 'Every stage with enough volume is within range of its benchmark.' : 'No outreach recorded yet.';
    if (worst && worst.vsBench < 0.5) { status = 'red'; why = worst.label + ' is ' + pct(worst.rate) + '% against a ' + pct(worst.bench) + '% benchmark.'; }
    else if (worst && worst.vsBench < 0.75) { status = 'amber'; why = worst.label + ' is ' + pct(worst.rate) + '% against a ' + pct(worst.bench) + '% benchmark.'; }
    var waitDays = pipe.filter(function (p) { return p.stage === 'awaiting founder' && p.sentToFounder; })
      .reduce(function (m, p) { return Math.max(m, daysBetween(p.sentToFounder, asOf)); }, 0);
    if (f.awaitingFounder >= 3) {
      var w = f.awaitingFounder + ' profiles have waited up to ' + waitDays + ' days for founder feedback.';
      if (status === 'green') { status = 'amber'; why = w; } else why += ' ' + w;
    }
    var mid = (role.band[0] + role.band[1]) / 2;
    var firstShortlist = pipe.filter(function (p) { return p.sentToFounder; }).map(function (p) { return p.sentToFounder; }).sort()[0];
    return {
      role: role, funnel: f, worst: worst, status: status, why: why, waitDays: waitDays,
      fix: worst && worst.vsBench < 0.75 ? STAGE_FIX[worst.stage] : (f.awaitingFounder >= 3 ? 'Ask the founder for a yes/no on the waiting profiles by tomorrow; candidates go cold after a week.' : 'Keep going. Watch the reply rate and time to first shortlist.'),
      daysOpen: role.started ? daysBetween(role.started, asOf) : null,
      daysToShortlist: firstShortlist && role.started ? daysBetween(role.started, firstShortlist) : null,
      feeAtStake: round1(role.openings * mid * FEE_RATE)
    };
  }

  function noticeRisk(p, c, asOf) {
    var pts = [], silent = daysBetween(p.lastContact || p.accepted, asOf);
    var hike = c.ctc ? (p.offerCtc - c.ctc) / c.ctc : null;
    if (silent >= 7) pts.push([30, 'No contact for ' + silent + ' days']);
    if (p.counteroffer === 'Yes') pts.push([30, 'Said they would consider a counteroffer']);
    else if (p.counteroffer === 'Maybe') pts.push([20, 'Unsure about a counteroffer']);
    if (c.notice >= 90) pts.push([15, '90-day notice period']);
    if (hike !== null && hike < 0) pts.push([15, 'Offer is ' + pct(-hike) + '% below current pay']);
    else if (hike !== null && pct(hike) < 25) pts.push([15, 'Hike only ' + pct(hike) + '% (under 25%)']);
    if (!p.hmCall) pts.push([10, 'No call with the founder since the offer']);
    var score = pts.reduce(function (a, b) { return a + b[0]; }, 0);
    var band = score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low';
    var plan = [], total = c.notice || 60;
    for (var day = 0; day <= total; day += 14) {
      var what = day === 0 ? 'Welcome call from the founder; send the offer summary' :
        day === 14 ? 'Share the first project they will own' :
        day === 28 ? 'Invite to a team lunch or a product demo' :
        day === 42 ? 'Ask the counteroffer question again; confirm the resignation is accepted' :
        day >= total - 14 ? 'Joining-week logistics: laptop, first-day plan' : 'Quick check-in call from the account manager';
      var dt = addDays(p.accepted, day);
      plan.push({ date: dt, what: what, done: d(dt) <= d(asOf) && d(dt) <= d(p.lastContact || p.accepted) });
    }
    return { score: score, band: band, points: pts, plan: plan, silentDays: silent, hike: hike };
  }

  // chance that a person at this stage ends up joining, by multiplying the benchmark rates still ahead
  var CHAIN = ['reply', 'interest', 'screen', 'founderYes', 'offer', 'accept', 'join'];
  var FROM = { 'contacted': 0, 'replied': 1, 'interested': 2, 'screened': 3, 'awaiting founder': 3, 'interview booked': 4, 'interviewing': 4, 'offer pending': 5, 'accepted': 6, 'joined': 7 };
  function pHire(p) {
    var from = FROM[p.stage];
    if (from === undefined) return 0;
    if (p.stage === 'contacted' && !p.nextStep) return 0;     // sequence finished with no reply
    var prob = 1;
    for (var i = from; i < CHAIN.length; i++) prob *= CHAIN[i] === 'join' ? JOIN_RATE : BENCH[CHAIN[i]];
    return prob;
  }

  function channelStats(touches) {
    var out = {};
    ['Email', 'WhatsApp', 'Call'].forEach(function (ch) {
      var sent = touches.filter(function (e) { return e.type === 'sent' && e.channel === ch; }).length;
      var rep = touches.filter(function (e) { return e.type === 'reply' && e.channel === ch; }).length;
      out[ch] = { sent: sent, replies: rep, rate: sent ? rep / sent : 0 };
    });
    return out;
  }

  function priorities(S) {
    var items = [], asOf = S.asOf, F = first(S.client.founder);
    S.notice.forEach(function (n) {
      if (n.risk.band !== 'Low') items.push({ tier: n.risk.band === 'High' ? 1 : 2, kind: 'Offer at risk', role: n.role.title, who: n.c.name, cand: n.c.id,
        action: 'Call ' + first(n.c.name) + ' today, not a text. Ask openly whether anything has changed; book a founder call this week.',
        why: n.risk.points.map(function (x) { return x[1]; }).join('; '), fee: round1(n.p.offerCtc * FEE_RATE) });
    });
    S.pipeline.forEach(function (p) {
      var role = S.roleById[p.role], c = S.byCand[p.cand];
      if (!role || !c) return;
      var mid = (role.band[0] + role.band[1]) / 2;
      if (p.stage === 'interview booked' && !p.confirmed && p.interview && daysBetween(asOf, p.interview) <= 1 && daysBetween(asOf, p.interview) >= 0)
        items.push({ tier: 1, kind: 'Interview not confirmed', role: role.title, who: c.name, cand: c.id,
          action: 'Confirm ' + first(c.name) + '\'s interview on ' + p.interview + ', or reschedule now.', why: 'Interview is ' + (daysBetween(asOf, p.interview) === 0 ? 'today' : 'tomorrow') + ' and the candidate has not confirmed.', fee: round1(mid * FEE_RATE) });
      if (p.stage === 'offer pending')
        items.push({ tier: 1, kind: 'Offer waiting on an answer', role: role.title, who: c.name, cand: c.id,
          action: 'Get the founder\'s answer and call ' + first(c.name) + ' back today.', why: (p.question || 'The candidate has an open question') + '. An open offer is the closest thing to revenue.', fee: round1((p.offerCtc || mid) * FEE_RATE) });
      if (p.awaitingUs)
        items.push({ tier: 2, kind: 'Reply waiting on us', role: role.title, who: c.name, cand: c.id,
          action: 'Answer ' + first(c.name) + ' on ' + (p.channel || 'their channel') + ' and book a 15-minute call.', why: 'Replied on ' + p.replied + '. Warm replies go cold within days.', fee: round1(mid * FEE_RATE) });
    });
    S.health.forEach(function (h, i) {
      if (h.filled) return;
      if (h.funnel.awaitingFounder >= 3)
        items.push({ tier: 2, kind: 'Founder feedback overdue', role: h.role.title, who: F,
          action: 'Ask ' + F + ' for a yes/no on ' + h.funnel.awaitingFounder + ' profiles by tomorrow; say that good candidates have other interviews.', why: 'Waiting up to ' + h.waitDays + ' days with no feedback.', fee: h.feeAtStake });
      if (h.status === 'red')
        items.push({ tier: 3, kind: 'Search stuck', role: h.role.title, who: F, action: h.fix, why: h.why, fee: h.feeAtStake });
      var b = S.briefs[i];
      if (b.verdict.status === 'red' && h.status !== 'red')
        items.push({ tier: 3, kind: 'Brief needs a rethink', role: b.role.title, who: F,
          action: 'Show ' + F + ' the pool numbers and offer the trade-offs: ' + b.verdict.options.slice(0, 2).map(function (o) { return o.label.toLowerCase() + ' (' + o.fits + ' fit)'; }).join(' or ') + '.',
          why: (b.verdict.base.fits ? 'Only ' + b.verdict.base.fits + ' ' + (b.verdict.base.fits === 1 ? 'person' : 'people') : 'Nobody') + ' in the pool of ' + S.candidates.length + ' ' + (b.verdict.base.fits > 1 ? 'meet' : 'meets') + ' every condition.', fee: h.feeAtStake });
    });
    var due = S.pipeline.filter(function (p) { return p.nextStep && p.nextStep.due && d(p.nextStep.due) <= d(asOf); });
    if (due.length) items.push({ tier: 4, kind: 'Follow-ups due', role: 'All roles', who: due.length + ' candidates',
      action: 'Send the scheduled WhatsApp nudges and calls (see Follow-ups).', why: 'Sequence: email on day 0, WhatsApp on day 2, call on day 4.', fee: 0 });
    items.sort(function (a, b) { return a.tier - b.tier || b.fee - a.fee; });
    items.forEach(function (t, i) { t.key = t.kind + '|' + t.role + '|' + t.who; t.n = i + 1; });
    return items;
  }

  function founderNote(S) {
    var F = first(S.client.founder);
    var lines = ['Hi ' + F + ', here is where your ' + S.summary.openings + ' hires stand this week (as of ' + S.asOf + ').', ''];
    S.health.forEach(function (h) {
      var f = h.funnel;
      lines.push('• ' + h.role.title + ' (' + h.role.openings + '): ' + f.contacted + ' contacted, ' + f.replied + ' replied, ' + f.sentToFounder + ' sent to you, ' + f.interviewed + ' interviewed, ' + f.accepted + ' accepted. ' +
        (h.status === 'green' ? 'On track.' : 'Needs attention: ' + h.why));
    });
    lines.push('');
    var asks = [];
    S.health.forEach(function (h) { if (h.funnel.awaitingFounder >= 3) asks.push('a yes/no on the ' + h.funnel.awaitingFounder + ' ' + h.role.title + ' profiles by tomorrow'); });
    S.health.forEach(function (h) { if (h.status === 'red' && h.worst && h.worst.stage === 'founderYes') asks.push('20 minutes to recalibrate the ' + h.role.title + ' brief using the rejected profiles'); });
    S.briefs.forEach(function (b) { if (b.verdict.status === 'red') asks.push('a decision on the ' + b.role.title + ' brief: ' + (b.verdict.base.fits ? 'only ' + b.verdict.base.fits + ' ' + (b.verdict.base.fits === 1 ? 'person' : 'people') + ' in our pool ' + (b.verdict.base.fits > 1 ? 'fit' : 'fits') : 'nobody in our pool fits') + ' every condition today'); });
    if (asks.length) { lines.push('What I need from you:'); asks.forEach(function (a, i) { lines.push((i + 1) + '. ' + a); }); lines.push(''); }
    lines.push('Next update on Monday. ' + (S.client.account_manager || 'Your account manager'));
    return lines.join('\n');
  }

  function calendar(S, days) {
    var ev = [], end = addDays(S.asOf, days);
    function inWin(x) { return x && d(x) >= d(S.asOf) && d(x) <= d(end); }
    S.pipeline.forEach(function (p) {
      var c = S.byCand[p.cand], role = S.roleById[p.role]; if (!c || !role) return;
      if (p.stage === 'interview booked' && inWin(p.interview)) ev.push({ date: p.interview, kind: 'Interview', text: c.name + ' · ' + role.title + (p.confirmed ? ' · confirmed' : ' · not confirmed'), cand: c.id, warn: !p.confirmed });
      if (p.nextStep && p.nextStep.due) {
        if (inWin(p.nextStep.due)) ev.push({ date: p.nextStep.due, kind: 'Follow-up', text: p.nextStep.channel + ' to ' + c.name + ' · ' + role.title, cand: c.id });
        else if (d(p.nextStep.due) < d(S.asOf)) ev.push({ date: S.asOf, kind: 'Follow-up', text: 'Overdue: ' + p.nextStep.channel + ' to ' + c.name, cand: c.id, warn: true });
      }
    });
    S.notice.forEach(function (n) {
      n.risk.plan.forEach(function (x) { if (inWin(x.date) && !x.done) ev.push({ date: x.date, kind: 'Notice check-in', text: n.c.name + ': ' + x.what, cand: n.c.id, warn: n.risk.band === 'High' }); });
      if (inWin(n.p.joinDate)) ev.push({ date: n.p.joinDate, kind: 'Joining', text: n.c.name + ' joins as ' + n.role.title, cand: n.c.id });
    });
    ev.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (b.warn ? 1 : 0) - (a.warn ? 1 : 0); });
    return ev;
  }

  function forecast(S) {
    return S.roles.map(function (role) {
      var mid = (role.band[0] + role.band[1]) / 2;
      var rows = S.pipeline.filter(function (p) { return p.role === role.id; });
      var exp = rows.reduce(function (a, p) { return a + pHire(p); }, 0);
      var expHires = Math.min(role.openings, exp);
      var accepted = rows.filter(function (p) { return p.stage === 'accepted' || p.stage === 'joined'; });
      var secured = accepted.reduce(function (a, p) { return a + (p.offerCtc || mid) * FEE_RATE; }, 0);
      var atRisk = S.notice.filter(function (n) { return n.role.id === role.id && n.risk.band === 'High'; }).reduce(function (a, n) { return a + n.p.offerCtc * FEE_RATE; }, 0);
      return { role: role, atStake: role.openings * mid * FEE_RATE, secured: secured, atRisk: atRisk, expHires: expHires, expFee: expHires * mid * FEE_RATE, rawExp: exp };
    });
  }

  // work backwards from hires to people to contact, at the given stage rates
  function planFunnel(hires, rates) {
    var need = hires, rows = [{ label: 'Hires who join', n: hires }];
    [['join', 'Accepted offers'], ['accept', 'Offers'], ['offer', 'Interviews'], ['founderYes', 'Profiles the founder reviews'],
     ['screen', 'Interested candidates'], ['interest', 'Replies'], ['reply', 'People to contact']].forEach(function (x) {
      need = need / Math.max(0.01, rates[x[0]]);
      rows.push({ label: x[1], n: Math.ceil(need - 1e-9), rate: rates[x[0]], key: x[0] });
    });
    return rows;
  }

  function analyze(ds) {
    var asOf = ds.asOf;
    var S = { asOf: asOf, client: ds.client, roles: ds.roles, candidates: ds.candidates, pipeline: ds.pipeline, touches: ds.touches, source: ds.source };
    S.byCand = {}; ds.candidates.forEach(function (c) { S.byCand[c.id] = c; });
    S.roleById = {}; ds.roles.forEach(function (x) { S.roleById[x.id] = x; });
    S.briefs = ds.roles.map(function (role) { return { role: role, verdict: briefVerdict(ds.candidates, role) }; });
    S.health = ds.roles.map(function (role, i) {
      var h = searchHealth(role, ds.pipeline.filter(function (p) { return p.role === role.id; }), asOf);
      var v = S.briefs[i].verdict;
      if (v.status === 'red') {
        var line = 'Brief check: ' + (v.base.fits ? 'only ' + v.base.fits + (v.base.fits === 1 ? ' person' : ' people') : 'nobody') + ' in the pool ' + (v.base.fits > 1 ? 'meet' : 'meets') + ' every condition.';
        if (h.status === 'green') { h.status = 'amber'; h.why = line; h.fix = 'Take the brief-check numbers to the founder and agree one trade-off in writing.'; }
        else h.why += ' ' + line;
      }
      if (h.funnel.accepted >= role.openings) {
        h.filled = true; h.status = 'green';
        h.why = 'Filled: ' + h.funnel.accepted + ' of ' + role.openings + ' accepted. What is left is getting them to join.';
        h.fix = 'Keep the notice-period check-ins going until joining day.';
      }
      return h;
    });
    S.notice = ds.pipeline.filter(function (p) { return p.stage === 'accepted' && S.byCand[p.cand] && S.roleById[p.role]; }).map(function (p) {
      var c = S.byCand[p.cand]; return { p: p, c: c, role: S.roleById[p.role], risk: noticeRisk(p, c, asOf) };
    }).sort(function (a, b) { return b.risk.score - a.risk.score; });
    S.channels = channelStats(ds.touches);
    var allF = funnel(ds.pipeline, asOf);
    S.allFunnel = allF;
    S.forecast = forecast(S);
    var sum = function (k) { return S.forecast.reduce(function (a, x) { return a + x[k]; }, 0); };
    S.summary = {
      source: ds.source, asOf: asOf, pool: ds.candidates.length, roles: ds.roles.length,
      openings: ds.roles.reduce(function (a, x) { return a + x.openings; }, 0),
      contacted: allF.contacted, replied: allF.replied, replyRate: allF.contacted ? allF.replied / allF.contacted : 0,
      sentToFounder: allF.sentToFounder, interviewed: allF.interviewed, offers: allF.offers, accepted: allF.accepted,
      messagesSent: ds.touches.filter(function (e) { return e.type === 'sent'; }).length,
      feeAtStake: round1(sum('atStake')), feeOnAccepted: round1(sum('secured')), feeAtRisk: round1(sum('atRisk')),
      expectedHires: round1(sum('expHires')), expectedFee: round1(sum('expFee')),
      red: S.health.filter(function (h) { return h.status === 'red'; }).length,
      amber: S.health.filter(function (h) { return h.status === 'amber'; }).length,
      green: S.health.filter(function (h) { return h.status === 'green'; }).length
    };
    S.today = priorities(S);
    S.summary.todayItems = S.today.length;
    S.note = founderNote(S);
    S.calendar = calendar(S, 21);
    return S;
  }

  // =====================================================================
  // 3. EXCEL <-> DATASET
  // =====================================================================
  // [column, meaning, example, required]
  var SHEETS = {
    Roles: [
      ['role_id', 'Short unique id', 'R1', true], ['title', 'Job title', 'Business Analyst', true], ['openings', 'How many hires', '2', true],
      ['years_min', 'Minimum years of experience', '2', true], ['years_max', 'Maximum years', '4', true],
      ['band_min_lpa', 'Bottom of the pay band, lakh ₹ a year', '14', true], ['band_max_lpa', 'Top of the pay band, lakh ₹ a year', '20', true],
      ['city', 'Job location', 'Bengaluru', true], ['remote', 'yes / no', 'no'],
      ['must_have', 'Must-have skills, separated by ;', 'SQL; Python; Dashboarding', true], ['nice_to_have', 'Nice-to-have skills, separated by ;', 'Power BI; A/B testing'],
      ['domains', 'Preferred industries, separated by ;', 'Lending; NBFC; Banking'], ['search_started', 'Date the search opened (YYYY-MM-DD)', '2026-11-18'],
      ['hard_problem', 'One line for outreach: the hard part of the role', 'building the weekly business review the leadership team trusts.']
    ],
    Candidates: [
      ['candidate_id', 'Short unique id', 'C001', true], ['name', 'Full name', 'Aarav Shah', true], ['current_title', 'Current job title', 'Analyst'],
      ['job_family', 'Group, used for filtering', 'Business analytics'], ['years', 'Years of experience', '3', true],
      ['current_ctc_lpa', 'Current pay, lakh ₹ a year', '12.5'], ['expected_ctc_lpa', 'Expected pay, lakh ₹ a year', '16', true],
      ['city', 'Current city', 'Mumbai', true], ['open_to_relocate', 'yes / no', 'yes'], ['notice_days', 'Notice period in days (blank = 60)', '60'],
      ['domain', 'Industry they work in', 'NBFC'], ['skills', 'Skills, separated by ;', 'SQL; Python; Excel', true], ['last_active_days', 'Days since last active', '12']
    ],
    Pipeline: [
      ['role_id', 'Which role', 'R1', true], ['candidate_id', 'Which candidate', 'C001', true],
      ['stage', 'One of: ' + Object.keys(STAGES).join(', '), 'interested', true],
      ['first_contacted', 'Date of the first message', '2026-11-20'], ['replied_on', 'Date they replied', '2026-11-22'], ['reply_channel', 'Email / WhatsApp / Call', 'WhatsApp'],
      ['awaiting_our_reply', 'yes if they replied and we have not answered', 'no'],
      ['next_step', 'If no reply yet: next channel (WhatsApp / Call)', ''], ['next_step_due', 'Date that follow-up is due', ''],
      ['sent_to_founder', 'Date the profile went to the founder', ''], ['interview_date', 'Date', ''], ['interview_confirmed', 'yes / no', ''],
      ['offer_date', 'Date', ''], ['offer_ctc_lpa', 'Offer, lakh ₹ a year', ''], ['offer_question', 'Open question on the offer', ''],
      ['accepted_on', 'Date', ''], ['join_date', 'Date (blank = accepted_on + notice)', ''], ['last_contact', 'Last time we spoke, after acceptance', ''],
      ['counteroffer_answer', 'Yes / Maybe / No to "would you stay if they matched?"', ''], ['founder_call_done', 'yes / no: founder called them since the offer', ''],
      ['note', 'Rejection reason or any note', '']
    ],
    Touches: [
      ['role_id', 'Which role', 'R1', true], ['candidate_id', 'Which candidate', 'C001', true], ['date', 'Date', '2026-11-20', true],
      ['type', 'sent or reply', 'sent', true], ['channel', 'Email / WhatsApp / Call', 'Email', true]
    ]
  };

  function yn(b) { return b === true ? 'yes' : b === false ? 'no' : ''; }
  function list(a) { return (a || []).join('; '); }

  function toSheets(ds) {
    var C = ds.client || {};
    return {
      Client: [['field', 'value'], ['name', C.name], ['stage', C.stage], ['founder', C.founder], ['model', C.model], ['ask', C.ask], ['account_manager', C.account_manager], ['as_of', ds.asOf]],
      Roles: [SHEETS.Roles.map(function (c) { return c[0]; })].concat(ds.roles.map(function (r) {
        return [r.id, r.title, r.openings, r.years[0], r.years[1], r.band[0], r.band[1], r.city, yn(!!r.remote), list(r.must), list(r.nice), list(r.domains), r.started || '', r.hard || ''];
      })),
      Candidates: [SHEETS.Candidates.map(function (c) { return c[0]; })].concat(ds.candidates.map(function (c) {
        return [c.id, c.name, c.title, c.family, c.years, c.ctc, c.expected, c.city, yn(!!c.relocate), c.notice, c.domain, list(c.skills), c.lastActive == null ? '' : c.lastActive];
      })),
      Pipeline: [SHEETS.Pipeline.map(function (c) { return c[0]; })].concat(ds.pipeline.map(function (p) {
        return [p.role, p.cand, p.stage, p.contacted || '', p.replied || '', p.channel || '', yn(!!p.awaitingUs), p.nextStep ? p.nextStep.channel : '', p.nextStep ? p.nextStep.due : '',
          p.sentToFounder || '', p.interview || '', p.interview ? yn(!!p.confirmed) : '', p.offerDate || '', p.offerCtc || '', p.question || '',
          p.accepted || '', p.joinDate || '', p.lastContact || '', p.counteroffer || '', p.stage === 'accepted' ? yn(!!p.hmCall) : '', p.why || ''];
      })),
      Touches: [SHEETS.Touches.map(function (c) { return c[0]; })].concat(ds.touches.map(function (e) { return [e.role, e.cand, e.date, e.type, e.channel]; }))
    };
  }

  function templateSheets() {
    var t = { Client: [['field', 'value'], ['name', 'Your client'], ['stage', 'e.g. Seed fintech, 20 people'], ['founder', 'Founder Name (CEO)'], ['model', 'Contingency: 15% of first-year CTC'], ['ask', 'What the founder wants'], ['account_manager', 'Rohit'], ['as_of', '']] };
    Object.keys(SHEETS).forEach(function (s) { t[s] = [SHEETS[s].map(function (c) { return c[0]; }), SHEETS[s].map(function (c) { return c[2]; })]; });
    return t;
  }

  function dictionary() {
    var rows = [['sheet', 'column', 'required', 'meaning', 'example']];
    rows.push(['Client', 'field / value', '', 'Optional. Rows: name, stage, founder, model, ask, account_manager, as_of (the "today" of the analysis; blank = today).', 'as_of | 2026-12-16']);
    Object.keys(SHEETS).forEach(function (s) { SHEETS[s].forEach(function (c) { rows.push([s, c[0], c[3] ? 'yes' : '', c[1], c[2]]); }); });
    return rows;
  }

  // ---- reading rows back (rows = arrays, as from SheetJS sheet_to_json with header:1) ----
  function norm(h) { return String(h == null ? '' : h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
  function toDate(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number' && v > 20000 && v < 80000) return iso(Math.round((v - 25569) * DAY));   // Excel serial date
    if (v instanceof Date && !isNaN(v)) return iso(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()));
    var s = String(v).trim(), m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);                  // DD/MM/YYYY (Indian format)
    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return 'BAD';
  }
  function num(v) { if (v === '' || v === null || v === undefined) return null; if (typeof v === 'number') return v; var x = parseFloat(String(v).replace(/lpa|lakhs?|[₹,\s]/gi, '')); return isNaN(x) ? 'BAD' : x; }
  function bool(v) { var s = String(v == null ? '' : v).trim().toLowerCase(); return s === 'yes' || s === 'y' || s === 'true' || s === '1'; }
  function splitList(v) { return String(v == null ? '' : v).split(/[;|\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }

  function readTable(rows, spec, report, sheet) {
    if (!rows || !rows.length) { report.errors.push(sheet + ': the sheet is empty.'); return null; }
    var hi = 0;
    while (hi < Math.min(5, rows.length - 1) && (rows[hi] || []).filter(function (x) { return x !== '' && x != null; }).length < 2) hi++;
    var head = (rows[hi] || []).map(norm), idx = {};
    var alias = { id: sheet === 'Candidates' ? 'candidate_id' : 'role_id', candidate: 'candidate_id', current_ctc: 'current_ctc_lpa', expected_ctc: 'expected_ctc_lpa', band_min: 'band_min_lpa', band_max: 'band_max_lpa', must_haves: 'must_have', nice_to_haves: 'nice_to_have', relocate: 'open_to_relocate', notice: 'notice_days', experience: 'years', years_of_experience: 'years' };
    head.forEach(function (h, i) { var k = alias[h] || h; if (idx[k] === undefined) idx[k] = i; });
    var missing = spec.filter(function (c) { return c[3] && idx[c[0]] === undefined; }).map(function (c) { return c[0]; });
    if (missing.length) { report.errors.push(sheet + ': missing required column(s): ' + missing.join(', ') + '.'); return null; }
    var unknown = head.filter(function (h) { return h && !spec.some(function (c) { return c[0] === (alias[h] || h); }); });
    if (unknown.length) report.warnings.push(sheet + ': ignored extra column(s): ' + unknown.join(', ') + '.');
    var out = [];
    for (var r = hi + 1; r < rows.length; r++) {
      var row = rows[r]; if (!row || !row.some(function (x) { return x !== '' && x != null; })) continue;
      var o = { _row: r + 1 };
      spec.forEach(function (c) { var v = idx[c[0]] === undefined ? '' : row[idx[c[0]]]; o[c[0]] = v == null ? '' : v; });
      out.push(o);
    }
    return out;
  }

  // book = { sheetName: rows[][] }. Needs at least Roles + Candidates.
  function fromSheets(book, fileName) {
    var report = { file: fileName || 'upload', errors: [], warnings: [], counts: {} };
    var names = Object.keys(book);
    var get = function (name) { var k = names.filter(function (s) { return norm(s) === norm(name); })[0] || names.filter(function (s) { return norm(s).indexOf(norm(name)) === 0; })[0]; return k ? book[k] : null; };
    var skillMap = {};
    var canon = function (s) { var k = s.toLowerCase(); if (!skillMap[k]) skillMap[k] = s; return skillMap[k]; };
    var client = { name: 'Your client', stage: '', founder: 'the founder', model: 'Contingency: 15% of first-year CTC', ask: '', account_manager: 'Your account manager' }, asOf = null;
    var cs = get('Client');
    if (cs) cs.forEach(function (row) { var k = norm(row[0]), v = row[1]; if (!k || k === 'field') return; if (k === 'as_of') asOf = toDate(v); else if (v !== undefined && v !== null && v !== '') client[k] = String(v); });
    if (!get('Roles')) report.errors.push('No sheet called "Roles". The workbook needs at least a Roles sheet and a Candidates sheet (download the template to see the layout).');
    if (!get('Candidates')) report.errors.push('No sheet called "Candidates".');
    if (report.errors.length) return { report: report, dataset: null };

    var roles = [];
    (readTable(get('Roles'), SHEETS.Roles, report, 'Roles') || []).forEach(function (o) {
      var r = { id: String(o.role_id).trim(), title: String(o.title).trim(), openings: num(o.openings), years: [num(o.years_min), num(o.years_max)], band: [num(o.band_min_lpa), num(o.band_max_lpa)],
        city: String(o.city).trim(), remote: bool(o.remote), must: splitList(o.must_have).map(canon), nice: splitList(o.nice_to_have).map(canon),
        domains: splitList(o.domains), started: toDate(o.search_started), hard: String(o.hard_problem || '').trim() };
      var bad = [];
      if (!r.id || !r.title) bad.push('id or title is empty');
      if (r.openings === null || r.openings === 'BAD' || r.openings < 1) bad.push('openings');
      if (r.years.some(function (x) { return x === null || x === 'BAD'; })) bad.push('years');
      if (r.band.some(function (x) { return x === null || x === 'BAD' || x <= 0; })) bad.push('pay band');
      if (r.started === 'BAD') { report.warnings.push('Roles row ' + o._row + ': search_started is not a date, ignored.'); r.started = null; }
      if (bad.length) { report.warnings.push('Roles row ' + o._row + ' skipped: check ' + bad.join(', ') + '.'); return; }
      if (r.years[0] > r.years[1]) r.years.reverse(); if (r.band[0] > r.band[1]) r.band.reverse();
      if (roles.some(function (x) { return x.id === r.id; })) { report.warnings.push('Roles row ' + o._row + ' skipped: duplicate id ' + r.id + '.'); return; }
      roles.push(r);
    });
    var cands = [], seen = {};
    (readTable(get('Candidates'), SHEETS.Candidates, report, 'Candidates') || []).forEach(function (o) {
      var c = { id: String(o.candidate_id).trim(), name: String(o.name).trim(), title: String(o.current_title || '').trim(), family: String(o.job_family || '').trim() || 'Unassigned',
        years: num(o.years), ctc: num(o.current_ctc_lpa), expected: num(o.expected_ctc_lpa), city: String(o.city).trim(), relocate: bool(o.open_to_relocate),
        notice: num(o.notice_days), domain: String(o.domain || '').trim(), skills: splitList(o.skills).map(canon), lastActive: num(o.last_active_days) };
      var bad = [];
      if (!c.id || !c.name) bad.push('id or name is empty');
      if (c.years === null || c.years === 'BAD') bad.push('years');
      if (c.expected === null || c.expected === 'BAD') bad.push('expected pay');
      if (bad.length) { report.warnings.push('Candidates row ' + o._row + ' skipped: check ' + bad.join(', ') + '.'); return; }
      if (c.ctc === 'BAD' || c.ctc === null) c.ctc = null;
      if (c.notice === null || c.notice === 'BAD') c.notice = 60;
      if (c.lastActive === 'BAD') c.lastActive = null;
      if (seen[c.id]) { report.warnings.push('Candidates row ' + o._row + ' skipped: duplicate id ' + c.id + '.'); return; }
      seen[c.id] = c; cands.push(c);
    });
    var noCtc = cands.filter(function (c) { return c.ctc === null; }).length;
    if (noCtc) report.warnings.push(noCtc + ' candidate(s) have no current pay; the "hike" signal in notice-period risk is skipped for them.');

    var pipe = [], touches = [], ps = get('Pipeline');
    var roleIds = {}; roles.forEach(function (x) { roleIds[x.id] = x; });
    if (ps) {
      (readTable(ps, SHEETS.Pipeline, report, 'Pipeline') || []).forEach(function (o) {
        var stage = String(o.stage).trim().toLowerCase();
        if (STAGES[stage] === undefined) { report.warnings.push('Pipeline row ' + o._row + ' skipped: unknown stage "' + o.stage + '".'); return; }
        var p = { role: String(o.role_id).trim(), cand: String(o.candidate_id).trim(), stage: stage };
        if (!roleIds[p.role] || !seen[p.cand]) { report.warnings.push('Pipeline row ' + o._row + ' skipped: role "' + p.role + '" or candidate "' + p.cand + '" not found.'); return; }
        var dates = { contacted: 'first_contacted', replied: 'replied_on', sentToFounder: 'sent_to_founder', interview: 'interview_date', offerDate: 'offer_date', accepted: 'accepted_on', joinDate: 'join_date', lastContact: 'last_contact' };
        Object.keys(dates).forEach(function (k) { var v = toDate(o[dates[k]]); if (v === 'BAD') report.warnings.push('Pipeline row ' + o._row + ': ' + dates[k] + ' is not a date, ignored.'); else if (v) p[k] = v; });
        if (o.reply_channel) p.channel = String(o.reply_channel).trim();
        if (bool(o.awaiting_our_reply)) p.awaitingUs = true;
        var nd = toDate(o.next_step_due);
        if (o.next_step && nd && nd !== 'BAD') p.nextStep = { channel: String(o.next_step).trim(), due: nd };
        if (p.interview) p.confirmed = bool(o.interview_confirmed);
        var oc = num(o.offer_ctc_lpa); if (oc && oc !== 'BAD') p.offerCtc = oc;
        if (o.offer_question) p.question = String(o.offer_question);
        if (o.counteroffer_answer) { var ca = String(o.counteroffer_answer).trim().toLowerCase(); p.counteroffer = ca.charAt(0).toUpperCase() + ca.slice(1); }
        p.hmCall = bool(o.founder_call_done);
        if (o.note) p.why = String(o.note);
        if (p.stage === 'accepted') {
          if (!p.accepted) { report.warnings.push('Pipeline row ' + o._row + ': "accepted" needs an accepted_on date; treated as an open offer.'); p.stage = 'offer pending'; }
          else {
            var rl = roleIds[p.role];
            if (!p.offerCtc) { p.offerCtc = (rl.band[0] + rl.band[1]) / 2; report.warnings.push('Pipeline row ' + o._row + ': no offer_ctc_lpa; used the band midpoint.'); }
            if (!p.joinDate) p.joinDate = addDays(p.accepted, seen[p.cand].notice);
          }
        }
        pipe.push(p);
      });
      var ts = get('Touches');
      if (ts) (readTable(ts, SHEETS.Touches, report, 'Touches') || []).forEach(function (o) {
        var dt = toDate(o.date), ch = String(o.channel).trim().toLowerCase(), ty = String(o.type).trim().toLowerCase();
        if (!dt || dt === 'BAD' || (ty !== 'sent' && ty !== 'reply')) { report.warnings.push('Touches row ' + o._row + ' skipped: check date and type.'); return; }
        touches.push({ role: String(o.role_id).trim(), cand: String(o.candidate_id).trim(), date: dt, type: ty, channel: ch === 'whatsapp' ? 'WhatsApp' : ch.charAt(0).toUpperCase() + ch.slice(1) });
      });
      else report.warnings.push('No Touches sheet: reply rates by channel will be empty.');
    } else report.warnings.push('No Pipeline sheet: Brief check, Matches and Candidates work; search health, follow-ups and notice watch stay empty until you add one.');
    if (!asOf || asOf === 'BAD') {
      var now = new Date(); asOf = iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
      report.warnings.push('No as_of date in a Client sheet, so "today" is ' + asOf + '.');
    }
    if (!roles.length) report.errors.push('No usable rows in Roles.');
    if (!cands.length) report.errors.push('No usable rows in Candidates.');
    report.counts = { roles: roles.length, candidates: cands.length, pipeline: pipe.length, touches: touches.length };
    if (report.errors.length) return { report: report, dataset: null };
    return { report: report, dataset: { source: report.file, asOf: asOf, client: client, roles: roles, candidates: cands, pipeline: pipe, touches: touches } };
  }

  function build() { return analyze(generate()); }

  var API = {
    SEED: SEED, FEE_RATE: FEE_RATE, JOIN_RATE: JOIN_RATE, MIN_N: MIN_N, BENCH: BENCH, STAGE_LABEL: STAGE_LABEL, STAGES: STAGES, LOST: LOST, BOARD: BOARD,
    WEIGHTS: WEIGHTS, SHEETS: SHEETS, generate: generate, analyze: analyze, build: build, scoreCandidate: scoreCandidate,
    briefCheck: briefCheck, briefVerdict: briefVerdict, noticeRisk: noticeRisk, pHire: pHire, planFunnel: planFunnel, funnel: funnel, reached: reached,
    toSheets: toSheets, fromSheets: fromSheets, templateSheets: templateSheets, dictionary: dictionary,
    daysBetween: daysBetween, addDays: addDays, pct: pct, round1: round1
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SearchDesk = API;
})(this);
