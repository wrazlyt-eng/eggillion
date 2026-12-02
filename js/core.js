/* EGGILLION — pure game logic (no DOM). Shared by the browser and the Node tests. */
(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./content.js') : root.EGG_CONTENT;
  const TZ = 'America/New_York';      // single daily reset timezone for every player
  const EPOCH = '2026-12-01';          // weight game Day #1
  const N = 6, SECS = 25, MAX = N * 100;

  // ---------- dates (always Eastern, never the device timezone) ----------
  const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  // Preview: ?preview=YYYY-MM-DD plays that day's game now (nothing is saved to the leaderboard)
  const PREVIEW = (() => { try { const m = /[?&]preview=(\d{4}-\d{2}-\d{2})/.exec(root.location ? root.location.search : ''); return m ? m[1] : null; } catch (e) { return null; } })();
  function dayKey(date) { return (!date && PREVIEW) ? PREVIEW : dayFmt.format(date || new Date()); }
  function addDays(key, n) { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dayNum(key) { return Math.round((Date.parse(key + 'T00:00:00Z') - Date.parse(EPOCH + 'T00:00:00Z')) / 864e5) + 1; }
  function msToNextDay(now) {
    now = now == null ? Date.now() : now;
    const today = dayKey(new Date(now));
    // step forward to the first instant whose ET date is tomorrow (handles DST correctly)
    let lo = now, hi = now + 26 * 3600e3;
    while (hi - lo > 500) { const mid = (lo + hi) / 2; if (dayKey(new Date(mid)) === today) lo = mid; else hi = mid; }
    return Math.max(0, hi - now);
  }

  // ---------- seeded RNG (same hash the trivia game used) ----------
  function rng(seed) { let h = 1779033703 ^ seed.length; for (const ch of seed) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19 } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296 } }
  function shuffle(list, seed) { const r = rng(seed), b = list.slice(); for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1));[b[k], b[j]] = [b[j], b[k]] } return b }

  // ---------- daily schedule ----------
  // Time is split into cycles. Each cycle uses every verified round once (no repeats inside a cycle),
  // and only rounds whose `added` date is on/before the cycle's first day — so new content never
  // reshuffles a cycle that's already underway.
  const verified = () => C.ROUNDS.filter(r => r.status === 'verified');
  function poolAt(key) { return verified().filter(r => r.added <= key).sort((a, b) => a.id < b.id ? -1 : 1); }
  const cycleCache = new Map();
  function cycleFor(key) {
    if (key < EPOCH) key = EPOCH;
    let start = EPOCH, c = 0;
    for (; ;) {
      const pool = poolAt(start), len = Math.max(1, Math.floor(pool.length / N));
      const end = addDays(start, len);
      if (key < end) return { c, start, len, pool };
      start = end; c++;
      if (c > 50000) throw new Error('schedule overflow');
    }
  }
  function buildCycle(cy) {
    const ck = cy.c + '|' + cy.start;
    if (cycleCache.has(ck)) return cycleCache.get(ck);
    // several deterministic attempts; keep the best-balanced cycle
    let bestDays = null, bestPen = 1e9;
    for (let attempt = 0; attempt < 40 && bestPen > 0; attempt++) {
      const days = tryCycle(cy, shuffle(cy.pool, 'eggillion-weigh-' + cy.c + (attempt ? '-' + attempt : '')), attempt);
      const pen = penalty(days);
      if (pen < bestPen) { bestPen = pen; bestDays = days; }
    }
    cycleCache.set(ck, bestDays);
    return bestDays;
  }
  function penalty(days) {
    let p = 0;
    days.forEach(day => {
      const cats = {}, units = new Set(), arts = new Set();
      day.forEach(r => { cats[r.cat] = (cats[r.cat] || 0) + 1; units.add(r.unit); if (arts.has(r.art)) p += 5; arts.add(r.art); });
      p += Math.max(0, Math.max(...Object.values(cats)) - 2) * 3 + (units.size < 2 ? 5 : 0);
    });
    return p;
  }
  function tryCycle(cy, order, attempt) {
    const remaining = order.slice(), days = [];
    // objects from the end of the previous cycle stay out of the first week of this one
    const prevDays = cy.c > 0 ? buildCycle(cycleFor(addDays(cy.start, -1))) : [];
    for (let d = 0; d < cy.len; d++) {
      const day = [], daysLeft = cy.len - d;
      const blocked = new Set();
      prevDays.slice(Math.max(0, prevDays.length - (7 - d))).forEach(pd => pd.forEach(r => blocked.add(r.id)));
      const left = {}; remaining.forEach(r => left[r.cat] = (left[r.cat] || 0) + 1);
      const quota = {}; for (const k in left) quota[k] = Math.max(1, Math.ceil(left[k] / daysLeft));
      for (let s = 0; s < N && remaining.length; s++) {
        const cats = {}, units = {}, arts = new Set(), pairs = new Set();
        day.forEach(r => { cats[r.cat] = (cats[r.cat] || 0) + 1; units[r.unit] = (units[r.unit] || 0) + 1; arts.add(r.art); pairs.add(r.left + '>' + r.right) });
        const ok = lvl => r => (lvl > 2 || !blocked.has(r.id)) && (lvl > 1 || !arts.has(r.art)) && (lvl > 1 || !pairs.has(r.left + '>' + r.right)) &&
          (lvl > 1 || (units[r.unit] || 0) < 3) && (lvl > 0 || (cats[r.cat] || 0) < quota[r.cat]) && (lvl > 1 || (cats[r.cat] || 0) < 3);
        let cand = [];
        for (let lvl = 0; lvl < 4 && !cand.length; lvl++) cand = remaining.filter(ok(lvl));
        let best = cand[0], bs = -1e9;
        cand.forEach((r, ix) => { const sc = (left[r.cat] || 0) / daysLeft - 1.5 * (cats[r.cat] || 0) - ix * 1e-3; if (sc > bs) { bs = sc; best = r } });
        day.push(best); remaining.splice(remaining.indexOf(best), 1); left[best.cat]--;
      }
      // spread the scale sizes: order the day light → heavy feels samey, so interleave
      day.sort((a, b) => a.g - b.g);
      const mixed = []; while (day.length) { mixed.push(day.shift()); if (day.length) mixed.push(day.pop()); }
      days.push(shuffle(mixed, 'eggillion-order-' + cy.c + '-' + d));
    }
    return days;
  }
  // Hand-picked days (round ids). These replace that day's normal pick.
  const PICKS = { '2026-12-01': ['krispy-kreme', 'wienermobile', 'lego-brick', 'emmy', 'zamboni', 'crunchwrap'],
    '2026-12-02': ['heisman', 'twinkie', 'hubble', 'peeps-chick', 'peloton-bike', 'lunar-rover'] };
  function roundsFor(key) {
    if (PICKS[key]) return PICKS[key].map(id => C.ROUNDS.find(r => r.id === id));
    const cy = cycleFor(key);
    const days = buildCycle(cy);
    const idx = Math.round((Date.parse((key < EPOCH ? EPOCH : key) + 'T00:00:00Z') - Date.parse(cy.start + 'T00:00:00Z')) / 864e5);
    return days[Math.min(idx, days.length - 1)];
  }

  // ---------- scale, units, precision ----------
  // From Day #2 the seesaw is LONGER: each end moves out to the next lighter/heavier reference object,
  // but points are still judged against the old, shorter gap — so the plank is longer and misses cost more.
  const LONG_FROM = '2026-12-01';
  const REF_ORDER = Object.keys(C.REFS).sort((a, b) => C.REFS[a].g - C.REFS[b].g);
  // From Day #2 (relaunched Dec 2) the ends are SPREAD: each day the real answer is placed at a random
  // spot between 10% and 90% of the plank (seeded per day + object), and the ends are built from
  // 1–5 of a reference object. Scoring compares guess and answer as a RATIO (so guessing double and
  // guessing half are equally wrong), closer always scores more, and within 1% is a perfect 100:
  // 5% off ≈ 88, 10% off ≈ 73, 25% off ≈ 30–42, 50% off ≈ 2–15. Plank length doesn't change difficulty.
  const SPREAD_FROM = '2026-12-02', PERFECT = Math.log(1.01), SCALE = 0.25, SHAPE = 1.3;
  const ENDS = []; REF_ORDER.forEach(k => { for (let m = 1; m <= 5; m++) ENDS.push({ k, m, g: C.REFS[k].g * m }); });
  const endRef = e => e.m === 1 ? C.REFS[e.k] : { ...C.REFS[e.k], name: C.REFS[e.k].name + ' ×' + e.m, g: e.g, mult: e.m };
  const spreadCache = new Map();
  function spreadEnds(round, day) {
    const ck = day + '|' + round.id; if (spreadCache.has(ck)) return spreadCache.get(ck);
    const g = round.g, t = 0.1 + 0.8 * rng('eggillion-spread-' + day + '-' + round.id)();
    let best = null;
    for (const a of ENDS) {
      if (a.g >= g || a.g < 0.02 * g) continue;
      for (const b of ENDS) {
        if (b.g <= g || (a.k === b.k && a.m >= b.m)) continue;
        const len = b.g - a.g; if (len < 0.6 * g || len > 5 * g) continue;
        const p = (g - a.g) / len;
        if (p < 0.06 || p > 0.94) continue;
        const cost = Math.abs(p - t) + 0.04 * Math.abs(Math.log(len / (1.6 * g))) + 0.012 * (a.m + b.m - 2);
        if (!best || cost < best.cost) best = { cost, a, b, t, p };
      }
    }
    spreadCache.set(ck, best); return best;
  }
  function scaleFor(round, day) {
    day = day || dayKey();
    const long = day >= LONG_FROM, spread = day >= SPREAD_FROM;
    const u = C.UNITS[round.unit];
    let L, R, span;
    const sp = spread ? spreadEnds(round, day) : null;
    if (sp) { L = endRef(sp.a); R = endRef(sp.b); span = 0.5 * round.g; }
    else {
      let lk = round.left, rk = round.right;
      if (long) { const i = REF_ORDER.indexOf(lk), j = REF_ORDER.indexOf(rk); if (i > 0) lk = REF_ORDER[i - 1]; if (j >= 0 && j < REF_ORDER.length - 1) rk = REF_ORDER[j + 1]; }
      L = C.REFS[lk]; R = C.REFS[rk];
      span = C.REFS[round.right].g - C.REFS[round.left].g; // scoring distance (the original, shorter seesaw)
    }
    const min = L.g, max = R.g, range = (max - min) / u.per;
    // fewest decimals that give ~100+ steps across the plank AND can show the true answer
    // closely enough to score a perfect 100
    let dec = Math.max(0, Math.min(2, Math.ceil(-Math.log10(range / 100))));
    while (dec < 3 && Math.abs(round10(round.g / u.per, dec) - round.g / u.per) > (span / u.per) * 0.002) dec++;
    return { min, max, per: u.per, unit: u.label, dec, L, R, span, long, spread: !!sp };
  }
  function round10(v, dec) { const f = Math.pow(10, dec); return Math.round(v * f) / f; }
  const _unused_round10 = (v, dec) => { const f = Math.pow(10, dec); return Math.round(v * f) / f; };
  function fmt(sc, grams) { // display string in the round's unit
    const v = round10(grams / sc.per, sc.dec);
    return v.toLocaleString('en-US', { minimumFractionDigits: sc.dec, maximumFractionDigits: sc.dec }) + ' ' + sc.unit;
  }
  // position (0..1) -> grams, snapped to the displayed precision so what you see is what's scored
  function guessAt(sc, pos) {
    pos = Math.max(0, Math.min(1, pos));
    const raw = sc.min + pos * (sc.max - sc.min);
    let g = round10(raw / sc.per, sc.dec) * sc.per;
    return Math.max(sc.min, Math.min(sc.max, g));
  }
  const posOf = (sc, grams) => (grams - sc.min) / (sc.max - sc.min);
  function scoreFor(sc, guessG, actualG) {
    if (sc.spread) {
      const d = Math.abs(Math.log(Math.max(guessG, 1e-9) / actualG));
      return d <= PERFECT + 1e-12 ? 100 : Math.max(0, Math.min(99, Math.round(100 * Math.exp(-Math.pow(d / SCALE, SHAPE)))));
    }
    const ne = Math.abs(guessG - actualG) / (sc.span || (sc.max - sc.min));
    return Math.max(0, Math.min(100, Math.round(100 * Math.max(0, 1 - 2 * ne))));
  }
  function offBy(sc, guessG, actualG) { // difference of the two displayed numbers
    const a = round10(guessG / sc.per, sc.dec), b = round10(actualG / sc.per, sc.dec);
    return round10(Math.abs(a - b), sc.dec) * sc.per;
  }

  // ---------- words ----------
  function verdict(p) {
    if (p >= 95) return { t: 'EGG-CELLENT!', mood: 'excellent' };
    if (p >= 85) return { t: 'EGG-CEPTIONAL!', mood: 'excellent' };
    if (p >= 70) return { t: 'NICE GUESS!', mood: 'good' };
    if (p >= 50) return { t: 'A LITTLE OFF!', mood: 'average' };
    if (p >= 25) return { t: 'THAT WAS A WOBBLE!', mood: 'poor' };
    return { t: 'OH, CRACK!', mood: 'poor' };
  }
  function rank(total) {
    if (total >= 600) return 'Eggillionaire';
    if (total >= 550) return 'Golden Chick';
    if (total >= 500) return 'Master Hatcher';
    if (total >= 400) return 'Egg-spert';
    if (total >= 300) return 'Farmhand';
    if (total >= 150) return 'Little Cracker';
    return 'Fresh Egg';
  }
  // giant egg: 0 intact … 4 pip-hole, 5 hatched chick, 6 golden chick (final only)
  const HATCH_AT = 400;
  function eggStage(total, final) {
    if (final && total >= MAX) return 6;
    if (final && total >= HATCH_AT) return 5;
    if (total >= 330) return 4;
    if (total >= 220) return 3;
    if (total >= 110) return 2;
    if (total > 0) return 1;
    return 0;
  }
  function shareText(key, pts, url) {
    const total = pts.reduce((a, b) => a + b, 0);
    return `EGGILLION #${dayNum(key)}\n\n${total}/${MAX} — ${rank(total)}\n\n` +
      pts.map(p => `${p >= 95 ? '🐣' : '🥚'} ${p}`).join('\n') + `\n\nCan you beat my weight?\n${url}`;
  }

  const api = { PREVIEW, LONG_FROM, SPREAD_FROM, TZ, EPOCH, N, SECS, MAX, HATCH_AT, dayKey, addDays, dayNum, msToNextDay, rng, shuffle, poolAt, cycleFor, roundsFor, scaleFor, fmt, guessAt, posOf, scoreFor, offBy, verdict, rank, eggStage, shareText, round10 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EGG_CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
