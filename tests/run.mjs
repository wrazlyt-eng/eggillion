// Content + logic tests. Run: node tests/run.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../js/content.js');
const G = require('../js/core.js');
let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.error('FAIL:', msg); } };

// ---- content bank ----
const ids = new Set();
const verified = C.ROUNDS.filter(r => r.status === 'verified');
for (const r of C.ROUNDS) {
  ok(!ids.has(r.id), `duplicate id ${r.id}`); ids.add(r.id);
  for (const k of ['id', 'cat', 'name', 'desc', 'g', 'unit', 'art', 'left', 'right', 'src', 'added']) ok(r[k] != null && r[k] !== '', `${r.id} missing ${k}`);
  ok(C.REFS[r.left] && C.REFS[r.right], `${r.id} has unknown refs`);
  ok(C.UNITS[r.unit], `${r.id} unknown unit`);
  if (!C.REFS[r.left] || !C.REFS[r.right]) continue;
  const sc = G.scaleFor(r, '2026-11-30'), pos = G.posOf(sc, r.g);
  ok(sc.min < r.g && r.g < sc.max, `${r.id}: answer ${r.g} not inside ${sc.min}..${sc.max}`);
  ok(pos >= 0.12 && pos <= 0.88, `${r.id}: answer sits at ${(pos * 100).toFixed(0)}% of the scale (want 12–88%)`);
  // the exact answer must be selectable and score 100
  const best = G.guessAt(sc, pos);
  ok(G.scoreFor(sc, best, r.g) === 100, `${r.id}: best possible guess scores ${G.scoreFor(sc, best, r.g)}`);
  ok(G.scoreFor(sc, G.guessAt(sc, 0), r.g) <= 76 && G.scoreFor(sc, G.guessAt(sc, 1), r.g) <= 76, `${r.id}: an endpoint guess scores too well`);
  // text must not leak the number
  const shown = G.fmt(sc, r.g).split(' ')[0];
  ok(!(r.name + ' ' + r.desc).includes(shown), `${r.id}: name/description reveals "${shown}"`);
  ok(!/\d+(\.\d+)?\s?(lb|oz|g|kg|pounds?|ounces?|grams?)\b/i.test(r.name + ' ' + r.desc) || r.id === 'paper-ream' || r.id === 'paper-sheet', `${r.id}: description contains a weight`);
}
for (const d of C.DRAFT_ROUNDS) ok(d.status === 'draft' && !ids.has(d.id), `draft ${d.id} collides or isn't draft`);

// ---- scoring formula ----
const fake = { left: 'baseball', right: 'dumbbell20', unit: 'lb', g: 16 * C.LB };
const sc = G.scaleFor(fake, '2026-11-30'), span = sc.max - sc.min;
const pts = off => G.scoreFor(sc, fake.g - off * span, fake.g);
ok(pts(0) === 100, 'exact = 100'); ok(pts(0.05) === 90, '5% = 90'); ok(pts(0.10) === 80, '10% = 80');
ok(pts(0.25) === 50, '25% = 50'); ok(pts(0.5) === 0, '50% = 0'); ok(pts(0.7) === 0, '70% = 0');
ok(Math.abs(G.guessAt(sc, 0) - sc.min) < 1e-6 && Math.abs(G.guessAt(sc, 1) - sc.max) < 1e-6, 'endpoints map to reference weights');
ok(Math.abs(G.guessAt(sc, 0.5) - (sc.min + sc.max) / 2) < sc.per * 0.06, 'middle maps to numeric midpoint');
ok(G.fmt(sc, 16 * C.LB) === '16.0 lb', 'format 16.0 lb, got ' + G.fmt(sc, 16 * C.LB));
ok(G.verdict(100).t === 'EGG-CELLENT!' && G.verdict(90).t === 'EGG-CEPTIONAL!' && G.verdict(70).t === 'NICE GUESS!' && G.verdict(50).t === 'A LITTLE OFF!' && G.verdict(25).t === 'THAT WAS A WOBBLE!' && G.verdict(24).t === 'OH, CRACK!', 'verdict bands');
ok(G.rank(0) === 'Fresh Egg' && G.rank(150) === 'Little Cracker' && G.rank(300) === 'Farmhand' && G.rank(487) === 'Egg-spert' && G.rank(500) === 'Master Hatcher' && G.rank(550) === 'Golden Chick' && G.rank(600) === 'Eggillionaire', 'ranks');

// ---- dates & schedule ----
ok(G.dayKey(new Date('2026-12-02T04:30:00Z')) === '2026-12-01', 'ET date before midnight');
ok(G.dayKey(new Date('2026-12-02T05:30:00Z')) === '2026-12-02', 'ET date after midnight');
ok(G.dayNum('2026-12-01') === 1, 'day 1');
const ms = G.msToNextDay(Date.parse('2026-12-01T23:00:00-05:00')); ok(Math.abs(ms - 3600e3) < 1000, 'countdown to ET midnight ' + ms);
const seenWithin = new Map(); let key = G.EPOCH;
const cycleLen = Math.floor(verified.length / 6);
for (let d = 0; d < 400; d++, key = G.addDays(key, 1)) {
  const rs = G.roundsFor(key);
  ok(rs.length === 6, `${key} has ${rs.length} rounds`);
  ok(new Set(rs.map(r => r.id)).size === 6, `${key} repeats an object`);
  ok(rs.every(r => r.status === 'verified'), `${key} uses unverified content`);
  ok(new Set(rs.map(r => r.unit)).size >= 2, `${key} uses one unit for everything`);
  const cats = {}; rs.forEach(r => cats[r.cat] = (cats[r.cat] || 0) + 1);
  ok(Math.max(...Object.values(cats)) <= 3, `${key} has ${JSON.stringify(cats)}`);
  for (const r of rs) { const last = seenWithin.get(r.id); ok(last == null || d - last >= Math.min(7, cycleLen - 1), `${r.id} repeats after ${d - last} days on ${key}`); seenWithin.set(r.id, d); }
  ok(JSON.stringify(G.roundsFor(key).map(r => r.id)) === JSON.stringify(rs.map(r => r.id)), 'deterministic');
}
// adding content later must not change days in a running cycle
const before = G.roundsFor('2026-12-05').map(r => r.id).join();
C.ROUNDS.push({ ...C.ROUNDS[0], id: 'zzz-test', added: '2026-12-04' });
ok(G.roundsFor('2026-12-05').map(r => r.id).join() === before, 'late content does not reshuffle the running cycle');
C.ROUNDS.pop();

// ---- share text ----
const s = G.shareText('2026-12-24', [92, 87, 100, 76, 82, 50], 'https://eggillion.netlify.app');
ok(s.startsWith('EGGILLION #24') && s.includes('487/600 — Egg-spert') && s.includes('🐣 100') && !/lb|oz/.test(s), 'share text');

// ---- spread seesaw (from Dec 2): answers land all over the plank, perfect 100 always reachable
{
  const days = Array.from({ length: 30 }, (_, k) => G.addDays(G.SPREAD_FROM, k));
  const bins = Array(10).fill(0); let mid = 0, n = 0;
  for (const r of C.ROUNDS.filter(r => r.status === 'verified')) for (const d of days) {
    const sc = G.scaleFor(r, d); ok(sc.spread, `${r.id} ${d}: spread ends found`);
    const p = G.posOf(sc, r.g); bins[Math.min(9, Math.floor(p * 10))]++;
    ok(p > 0.04 && p < 0.96, `${r.id} ${d}: answer too close to an end (${p})`);
    ok(G.scoreFor(sc, G.guessAt(sc, p), r.g) === 100, `${r.id} ${d}: perfect 100 reachable`);
    mid += G.scoreFor(sc, G.guessAt(sc, .5), r.g); n++;
    // closer is always at least as good, on both sides, and strictly better until points hit 0
    let prev = 101;
    for (let k = 0; k <= 50; k++) for (const dir of [-1, 1]) {
      const q = p + dir * k * 0.02; if (q < 0 || q > 1) continue;
      const g1 = G.guessAt(sc, q), g2 = G.guessAt(sc, p + dir * (k + 1) * 0.02);
      if (Math.abs(g2 - r.g) > Math.abs(g1 - r.g)) ok(G.scoreFor(sc, g2, r.g) <= G.scoreFor(sc, g1, r.g), `${r.id} ${d}: farther guess scored more`);
    }
  }
  ok(bins[1] + bins[2] + bins[3] + bins[4] > n * 0.3 && bins[5] + bins[6] + bins[7] + bins[8] > n * 0.3, 'answers land on both halves: ' + bins.join(' '));
  ok(mid / n < 45, 'spread seesaw: parking in the middle averages under 45 (' + (mid / n).toFixed(1) + ')');
  ok(G.roundsFor('2026-12-02').every(Boolean), 'Dec 2 picks all exist');
}
console.log(`${verified.length} verified rounds (${cycleLen} days per cycle), ${C.DRAFT_ROUNDS.length} drafts`);
console.log(`${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);

// ---- longer seesaw (from Day #2): every answer still reachable for a perfect 100, and parking in the middle scores poorly
{
  let mid = 0, n = 0;
  for (const r of C.ROUNDS.filter(r => r.status === 'verified')) {
    const sc = G.scaleFor(r, G.LONG_FROM), best = G.guessAt(sc, G.posOf(sc, r.g));
    ok(G.scoreFor(sc, best, r.g) === 100, `${r.id}: long seesaw best guess scores ${G.scoreFor(sc, best, r.g)}`);
    const p = G.posOf(sc, r.g); ok(p > 0.02 && p < 0.98, `${r.id}: answer sits at the very end of the long seesaw`);
    mid += G.scoreFor(sc, G.guessAt(sc, .5), r.g); n++;
  }
  ok(mid / n < 30, 'long seesaw: guessing the middle should average under 30');
}
