/* EGGILLION — The Daily Weight Game (browser UI). */
(function () {
  'use strict';
  const G = window.EGG_CORE, C = window.EGG_CONTENT, ART = window.EGG_ART;
  const $ = id => document.getElementById(id);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  };
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CFG = window.EGG_CONFIG || {};
  const SITE = CFG.siteUrl || location.origin;
  const BY_ID = Object.fromEntries(C.ROUNDS.filter(r => r.status === 'verified').map(r => [r.id, r]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // leaderboard name filter (the database enforces the same list)
  const BAD_NAME = /(fuck|shit|bitch|cunt|nigg|faggot|pussy|whore|slut|nazi|hitler|retard|porn|asshole|twat|kike|cumshot|dildo|jizz)/;
  const nameOk = n => !BAD_NAME.test(String(n || '').toLowerCase().replace(/[^a-z]/g, ''));
  const cleanName = n => { n = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 20); return nameOk(n) ? n : ''; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // same device id + nickname as the original trivia game, so returning players keep their name
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const me = store.get('egg-me') || { id: uuid(), name: '' };
  if (!me.id) me.id = uuid();
  store.set('egg-me', me);

  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms || 2600);
  }

  // ======================= SOUND (synthesized, no files) =======================
  const Sound = (() => {
    let ctx = null, on = store.get('egg-sound'); if (on == null) on = true;
    function ac() {
      if (!on) return null;
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(f, t0, dur, type, vol, f2) {
      const c = ac(); if (!c) return; const t = c.currentTime + t0;
      const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .12, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .05);
    }
    function noise(t0, dur, freq, vol, q, type, sharp) {
      const c = ac(); if (!c) return;
      const n = Math.max(1, Math.floor(c.sampleRate * dur)), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, sharp || 3);
      const s = c.createBufferSource(); s.buffer = b;
      const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      const g = c.createGain(); g.gain.value = vol || .3;
      s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + t0);
    }
    // eggshell crack: a dull "tok" on the shell, then a run of tiny brittle snaps that get closer together
    function shell(t0, power) {
      power = power == null ? .5 : power;
      tone(380 + Math.random() * 60, t0, .05, 'triangle', .16, 200);       // knock on the shell
      noise(t0, .03, 1400, .5, 1.2, 'bandpass', 4);                         // body of the knock
      const snaps = 3 + Math.round(power * 6);
      let t = t0 + .012;
      for (let k = 0; k < snaps; k++) {
        noise(t, .006 + Math.random() * .012, 3200 + Math.random() * 3500, .35 + Math.random() * .3, .9, 'highpass', 6);
        t += .012 + Math.random() * (.05 - power * .025);
      }
      if (power > .6) noise(t, .09, 2600, .22, .7, 'bandpass', 2);           // crunchy tail for big cracks
    }
    const fx = {
      click() { noise(0, .06, 900, .55, 2); tone(170, 0, .1, 'triangle', .18, 90); },
      tick() { tone(1500, 0, .025, 'sine', .03); },
      tap() { tone(620, 0, .05, 'triangle', .06); },
      lockin() { shell(0, .45); },                                           // placing your answer
      crack() { shell(0, .7); },
      bigcrack() { shell(0, 1); shell(.16, .8); },
      plop() { tone(210, 0, .09, 'sine', .14, 120); noise(0, .025, 700, .25, 1.5); },   // egg settles on the plank
      tock(n) { tone(n <= 1 ? 1180 : 880, 0, .07, 'square', .045); },        // last 5 seconds
      buzz() { tone(150, 0, .32, 'sawtooth', .07, 110); },                   // time's up
      whoosh() { noise(0, .22, 900, .14, .6, 'bandpass', 1.2); },             // new object slides in
      coin(n) { tone(900 + n * 8, 0, .04, 'square', .025); },                // points counting up
      good() { [659.3, 987.8].forEach((f, i) => tone(f, i * .08, .22, 'sine', .08)); },
      meh() { [523.3, 493.9].forEach((f, i) => tone(f, i * .12, .2, 'triangle', .07)); },
      chime() { [880, 1108.7, 1318.5, 1760].forEach((f, i) => tone(f, i * .09, .38, 'sine', .08)); },
      chirp() { [0, .2, .42].forEach(t => tone(2300, t, .09, 'sine', .07, 3500)); },
      bonk() { tone(230, 0, .2, 'triangle', .14, 110); },
      sad() { [392, 370, 349.2, 311.1].forEach((f, i) => tone(f, i * .2, i === 3 ? .5 : .2, 'triangle', .07, i === 3 ? 280 : 0)); },
    };
    return {
      play(n, a) { try { if (fx[n]) fx[n](a); } catch (e) { } },
      unlock() { ac(); },
      get on() { return on; },
      toggle() { on = !on; store.set('egg-sound', on); if (on) ac(); return on; },
    };
  })();

  // ======================= SUPABASE (optional, never blocks play) =======================
  let SB = null;
  try { if (!G.PREVIEW && window.supabase && CFG.url && CFG.anonKey) SB = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: false } }); } catch (e) { SB = null; }

  // ======================= STATE =======================
  const KEY = 'egg-weigh-v3' + (G.PREVIEW ? '-preview' : ''), HKEY = 'egg-weigh-hist' + (G.PREVIEW ? '-preview' : '');
  let today = G.dayKey();
  let hist = store.get(HKEY) || {};
  // Relaunches (Dec 1 evening, Dec 2 morning): a game played on an older set for that day is archived
  // (under the day before Day #1) so everyone can play the new set
  ['2026-12-01', '2026-12-02'].forEach(d => { const h = hist[d]; if (!h || G.PREVIEW) return; const ids = G.roundsFor(d).map(r => r.id);
    if (!(Array.isArray(h.ids) && h.ids.join() === ids.join())) { const k = d === '2026-12-01' ? '2026-11-30' : '2026-11-29'; if (!hist[k]) hist[k] = h; delete hist[d]; store.set(HKEY, hist); } });
  let S = null; // today's game state
  const save = () => store.set(KEY, S);
  function freshState(day) {
    const rs = G.roundsFor(day);
    return { v: 1, day, ids: rs.map(r => r.id), i: 0, rounds: rs.map(() => ({ pos: .5, deadline: 0, guessG: null, pts: null })), synced: rs.map(() => false), finished: false };
  }
  function loadState() {
    const s = store.get(KEY);
    if (s && s.v === 1 && s.day === today && Array.isArray(s.ids) && s.ids.length === G.N && s.ids.every(id => BY_ID[id]) && s.ids.join() === G.roundsFor(today).map(r => r.id).join() && Array.isArray(s.rounds)) { s.rounds.forEach((r, i) => { if (r.guessG != null && r.pts != null) { const rd = BY_ID[s.ids[i]]; r.pts = G.scoreFor(G.scaleFor(rd, s.day), r.guessG, rd.g); } }); return s; }
    if (s && s.day && s.day !== today && Array.isArray(s.rounds) && !s.finished) {
      // an unfinished game from an earlier day: keep what was scored in the history, then let it go
      const pts = s.rounds.map(r => r.pts).filter(p => p != null);
      if (pts.length && !hist[s.day]) { hist[s.day] = { done: false, s: pts.reduce((a, b) => a + b, 0), p: pts, ids: s.ids }; store.set(HKEY, hist); }
      pushSync(s);
    }
    return null;
  }
  const totalOf = s => s ? s.rounds.reduce((a, r) => a + (r.pts || 0), 0) : 0;
  const doneCount = s => s ? s.rounds.filter(r => r.pts != null).length : 0;

  async function pushSync(s) {
    s = s || S; if (!SB || !s) return;
    const rows = [];
    s.rounds.forEach((r, i) => { if (r.pts != null && !s.synced[i]) rows.push({ player: me.id, player_name: cleanName(me.name), day: s.day, round_no: i + 1, round_id: s.ids[i], guess_g: Math.round(r.guessG * 1000) / 1000, points: r.pts }); });
    if (!rows.length || pushSync.busy) return;
    pushSync.busy = true;
    try {
      const { error } = await SB.from('weigh_plays').upsert(rows, { onConflict: 'player,day,round_no', ignoreDuplicates: true });
      if (!error || error.code === '23505') { rows.forEach(r => { s.synced[r.round_no - 1] = true; }); if (s === S) save(); else store.set(KEY, S); }
    } catch (e) { /* offline: try again later */ }
    pushSync.busy = false;
  }
  window.addEventListener('online', () => pushSync());

  // ======================= SCREENS =======================
  let screen = 'home';
  function show(name) {
    screen = name;
    ['home', 'play', 'results'].forEach(n => { $(n).hidden = n !== name; });
    document.body.classList.toggle('on-play', name === 'play');
    if (name === 'home') $('slotHome').appendChild($('farm'));
    if (name === 'results') $('slotResults').appendChild($('farm'));
    if (name === 'play') $('farmPark').appendChild($('farm'));
    window.scrollTo(0, 0);
  }

  // ======================= FARM + GIANT EGG =======================
  const farm = $('farm'), eggall = $('eggall');
  const cks = [...document.querySelectorAll('#cracks .ck')];
  const HENS = [[8, 3, 15, 1], [23, 9, 10, 1], [77, 9, 10, -1], [92, 3, 15, -1]];
  const henSVG = (d, col) => `<svg viewBox="0 0 110 100"><g class="bod">
<g class="lg"><path d="M46 74 L43 93 M43 93 l-7 3 M43 93 l6 2" stroke="#f08c00" stroke-width="4" stroke-linecap="round" fill="none"/></g>
<g class="lg"><path d="M60 74 L62 93 M62 93 l-6 3 M62 93 l7 2" stroke="#f08c00" stroke-width="4" stroke-linecap="round" fill="none"/></g>
<path d="M24 54 Q6 30 18 20 Q24 34 34 40Z" fill="${col}" stroke="#30251B" stroke-width="3.5" stroke-linejoin="round"/>
<ellipse cx="52" cy="58" rx="31" ry="22" fill="${col}" stroke="#30251B" stroke-width="3.5"/>
<path d="M36 56 Q48 72 62 58" fill="none" stroke="#30251B" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>
<g class="hd" style="animation-delay:${d}s">
<path d="M64 50 Q62 32 72 26 L84 40 Q80 52 70 56Z" fill="${col}"/>
<circle cx="78" cy="32" r="14" fill="${col}" stroke="#30251B" stroke-width="3.5"/>
<path d="M70 20 q2 -10 7 -4 q2 -9 7 -1 q5 -5 5 5Z" fill="#ED3540" stroke="#30251B" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M90 30 l12 4 l-12 5Z" fill="#FFB703" stroke="#30251B" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M88 40 q4 8 -1 10 q-4 -4 1 -10Z" fill="#ED3540"/>
<circle class="eye" cx="82" cy="29" r="2.8" fill="#30251B" style="animation-delay:${d * 1.7}s"/></g></g></svg>`;
  const flock = $('flock');
  flock.innerHTML = HENS.map((h, k) => `<div class="chk" style="left:${h[0]}%;bottom:${h[1]}%;--s:${h[2]};--f:${h[3]};margin-left:${-h[2] / 2}%">${henSVG((k * .7).toFixed(1), k % 3 === 1 ? '#f4e3c3' : '#ffffff')}</div>`).join('') +
    [6, 18, 36, 64, 82, 95].map((x, k) => `<svg class="tuft" style="left:${x}%;animation-delay:${-k * .6}s" viewBox="0 0 26 22"><path d="M3 22 Q5 8 2 2 Q9 10 10 22 M10 22 Q12 4 14 0 Q16 10 16 22 M16 22 Q20 8 25 5 Q21 14 22 22" fill="#56BE29" stroke="#30251B" stroke-width="2" stroke-linejoin="round"/></svg>`).join('');
  const hens = [...flock.querySelectorAll('.chk')];
  function scatter(power) {
    if (reduced()) return;
    hens.forEach((el, k) => {
      const base = HENS[k][3], dir = Math.random() < .5 ? -1 : 1, dist = (30 + power * 160) * (.6 + Math.random() * .7);
      el.classList.add('run'); el.style.setProperty('--f', dir); el.style.setProperty('--dx', dir * dist + 'px');
      setTimeout(() => { el.style.setProperty('--f', -dir); el.style.setProperty('--dx', '0px'); }, 800 + k * 60);
      setTimeout(() => { el.classList.remove('run'); el.style.setProperty('--f', base); }, 1650 + k * 60);
    });
  }
  function setCracks(total) {
    const frac = Math.min(1, total / G.HATCH_AT);
    const n = Math.round(frac * (cks.length - 1));
    cks.forEach((c, k) => c.classList.toggle('on', k < n));
    farm.classList.toggle('holed', G.eggStage(total, false) >= 4);
    const mc = document.querySelectorAll('#minegg .mc'), m = Math.round(frac * mc.length);
    mc.forEach((c, k) => { c.style.display = k < m ? '' : 'none'; });
  }
  function setEgg(total, final) {
    const st = G.eggStage(total, final);
    setCracks(total);
    farm.classList.toggle('hatch', st >= 5);
    farm.classList.toggle('golden', st >= 6);
    hens.forEach(h => h.classList.toggle('party', st >= 5));
    farm.querySelectorAll('.sparkle').forEach(s => s.remove());
    if (st >= 6) addSparkles();
    return st;
  }
  function addSparkles() {
    [[28, 20], [70, 14], [80, 46], [18, 50], [50, 6]].forEach((p, k) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('class', 'sparkle');
      s.style.left = p[0] + '%'; s.style.top = p[1] + '%'; s.style.animationDelay = (k * .3) + 's';
      s.innerHTML = '<path d="M10 0 L12.5 7.5 L20 10 L12.5 12.5 L10 20 L7.5 12.5 L0 10 L7.5 7.5Z" fill="#FFD85A" stroke="#30251B" stroke-width="1.5"/>';
      farm.appendChild(s);
    });
  }
  function wobbleEgg(power) {
    if (reduced()) return;
    eggall.style.setProperty('--w', (0.6 + power * 2.8) + 'deg');
    eggall.classList.remove('wob'); void eggall.getBoundingClientRect(); eggall.classList.add('wob');
  }
  function chips(power) {
    if (reduced()) return;
    for (let c = 0; c < 4 + Math.round(power * 10); c++) {
      const d = document.createElement('i'); d.className = 'chip';
      const ang = (Math.random() - .5) * Math.PI * 1.2;
      d.style.setProperty('--w', (7 + Math.random() * 9) + 'px');
      d.style.setProperty('--dx', (Math.sin(ang) * (60 + Math.random() * 120 * power + 40)) + 'px');
      d.style.setProperty('--up', (-40 - Math.random() * 90 * (.5 + power)) + 'px');
      d.style.setProperty('--r', ((Math.random() - .5) * 720) + 'deg');
      farm.appendChild(d); setTimeout(() => d.remove(), 1000);
    }
  }

  // ======================= HOME =======================
  async function renderHome() {
    today = G.dayKey();
    hist = store.get(HKEY) || {};
    S = loadState();
    $('dayno').textContent = 'DAY #' + G.dayNum(today);
    const finished = !!(S && S.finished) || !!(hist[today] && hist[today].done);
    $('go').textContent = finished ? 'View today’s results' : 'Crack today’s egg';
    const n = doneCount(S);
    $('homeNote').textContent = !finished && n > 0 ? `Round ${n + 1} of 6 is waiting for you.` : '';
    const total = finished ? (S ? totalOf(S) : hist[today].s) : totalOf(S);
    setEgg(total, finished);
    loadPlayerCount();
    if (finished) loadHomeBoard(total); else $('homeLb').hidden = true;
  }
  async function loadPlayerCount() {
    const el = $('players'); if (!SB) { el.textContent = ''; return; }
    try {
      const { count, error } = await SB.from('weigh_daily').select('player', { count: 'exact', head: true }).eq('day', today);
      if (error || count == null) { el.textContent = ''; return; }
      el.textContent = count ? `🟢 ${count.toLocaleString()} ${count === 1 ? 'player' : 'players'} today` : '🟢 Be the first today';
    } catch (e) { el.textContent = ''; }
  }

  // ======================= PLAY =======================
  const egg = $('egg'), track = $('track'), beam = $('beam'), scaleEl = $('scale');
  let lastTock = -1, cur = null, sc = null, pos = .5, locked = false, raf = 0, dragging = false, grab = 0, lastX = 0, leanT = 0, lastTick = -1, lastSave = 0;

  function pipSVG() { return '<svg class="pip" viewBox="0 0 40 50"><path d="M20 3 C31 3 37 20 37 30 C37 42 30 47 20 47 C10 47 3 42 3 30 C3 20 9 3 20 3Z"/><path class="cr" d="M7 25 l7 4 l5 -6 l6 6 l7 -5"/></svg>'; }
  function renderHud() {
    $('rnd').textContent = `ROUND ${Math.min(S.i + 1, G.N)}/${G.N}`;
    $('pts').textContent = `${totalOf(S)} PTS`;
    const pips = $('pips');
    if (!pips.children.length) pips.innerHTML = Array.from({ length: G.N }, pipSVG).join('');
    [...pips.children].forEach((p, k) => {
      const r = S.rounds[k];
      p.setAttribute('class', 'pip' + (k === S.i && r.pts == null ? ' now' : '') + (r.pts != null ? ' done ' + (r.pts >= 95 ? 'p95' : r.pts >= 70 ? 'p70' : r.pts >= 25 ? 'p25' : 'p0') : ''));
    });
    setCracks(totalOf(S));
  }

  function startGame() {
    Sound.unlock();
    today = G.dayKey();
    if (!S || S.day !== today) S = loadState() || freshState(today);
    save();
    if (S.finished || S.i >= G.N) return showResults(false);
    show('play');
    enterRound(S.i, true);
  }

  function enterRound(i, first) {
    const st = S.rounds[i];
    cur = BY_ID[S.ids[i]]; sc = G.scaleFor(cur, S.day);
    locked = st.pts != null;
    renderHud();
    // object
    $('obj').innerHTML = ART.svg(cur.art);
    $('objName').textContent = cur.name;
    $('objDesc').textContent = cur.desc || '';
    const stg = $('stage'); stg.classList.remove('enter'); void stg.offsetWidth; stg.classList.add('enter');
    // seesaw ends
    $('refL').innerHTML = ART.svg(sc.L.art); $('refR').innerHTML = ART.svg(sc.R.art);
    $('refLL').innerHTML = `<b></b><span></span>`; $('refRL').innerHTML = `<b></b><span></span>`;
    $('refLL').querySelector('b').textContent = sc.L.name.replace(/^An? /, '').replace(/^\w/, c => c.toUpperCase());
    $('refRL').querySelector('b').textContent = sc.R.name.replace(/^An? /, '').replace(/^\w/, c => c.toUpperCase());
    $('refLL').querySelector('span').textContent = G.fmt(sc, sc.min);
    $('refRL').querySelector('span').textContent = G.fmt(sc, sc.max);
    $('ticks').innerHTML = Array.from({ length: 41 }, (_, k) => `<i class="tick${k % 10 === 0 ? ' major' : k % 2 === 0 ? ' mid' : ''}" style="left:${k * 2.5}%"></i>`).join('');
    egg.setAttribute('aria-valuemin', 0); egg.setAttribute('aria-valuemax', 100);
    // reset reveal bits
    const ans = $('answer'); ans.hidden = true; ans.innerHTML = '';
    $('gap').style.width = '0'; scaleEl.classList.remove('revealed');
    egg.className = 'egg mood-idle';
    beam.style.transform = '';
    $('result').hidden = true; $('lock').hidden = false; $('lock').disabled = locked;
    if (!locked && !st.deadline) { st.deadline = Date.now() + G.SECS * 1000; save(); }
    setPos(st.pos == null ? .5 : st.pos, true);
    if (locked) { drawTimer(0); reveal(false); }
    else { lastTock = -1; loop(); Sound.play('whoosh'); }
  }

  // ---- timer (deadline-based: survives refresh, tab switches, backgrounding) ----
  function drawTimer(ms) {
    ms = clamp(ms, 0, G.SECS * 1000);
    const s = Math.ceil(ms / 1000);
    $('secs').textContent = `0:${String(s).padStart(2, '0')}`;
    $('ring').style.strokeDashoffset = (94.25 * (1 - ms / (G.SECS * 1000))).toFixed(2);
    $('timer').classList.toggle('low', ms > 0 && ms <= 5000);
  }
  function loop() {
    cancelAnimationFrame(raf);
    const step = () => {
      if (locked || screen !== 'play') return;
      const left = S.rounds[S.i].deadline - Date.now();
      drawTimer(left);
      const sl = Math.ceil(left / 1000); if (sl <= 5 && sl >= 1 && sl !== lastTock) { lastTock = sl; Sound.play('tock', sl); }
      if (left <= 0) { submit(true); return; }
      raf = requestAnimationFrame(step);
    };
    step();
  }
  // rAF pauses in background tabs — re-check the deadline whenever we come back
  setInterval(() => { if (screen === 'play' && !locked && S && S.rounds[S.i].deadline - Date.now() <= 0) submit(true); }, 500);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (S) save(); }
    else if (screen === 'play' && !locked) loop();
    else if (screen === 'home' && G.dayKey() !== today) renderHome();
  });
  window.addEventListener('pagehide', () => { if (S) save(); });

  // ---- the egg on the seesaw ----
  function setPos(p, instant) {
    pos = clamp(p, 0, 1);
    egg.style.left = (pos * 100) + '%';
    const g = G.guessAt(sc, pos), txt = G.fmt(sc, g);
    $('tagv').textContent = txt;
    egg.setAttribute('aria-valuenow', Math.round(pos * 100));
    egg.setAttribute('aria-valuetext', txt);
    if (!locked) beam.style.transform = `rotate(${((pos - .5) * 3).toFixed(2)}deg)`;
    clampTag();
    if (!locked && S) {
      S.rounds[S.i].pos = pos;
      const now = Date.now(); if (instant || now - lastSave > 300) { lastSave = now; save(); }
      const t = Math.floor(pos * 40); if (t !== lastTick && !instant) { if (lastTick !== -1) Sound.play('tick'); lastTick = t; }
    }
  }
  function clampTag() {
    const tag = $('tag'), W = track.clientWidth, tw = tag.offsetWidth;
    if (!W || !tw) return;
    const x = pos * W; let tx = 0;
    if (tw >= W) tx = W / 2 - x;
    else if (x - tw / 2 < -8) tx = -8 - (x - tw / 2);
    else if (x + tw / 2 > W + 8) tx = W + 8 - (x + tw / 2);
    tag.style.setProperty('--tx', tx + 'px');
  }
  window.addEventListener('resize', () => { if (screen === 'play' && sc) { clampTag(); if (scaleEl.classList.contains('revealed')) placeReveal(); } });

  const fromX = x => { const r = $('hit').getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1); };
  scaleEl.addEventListener('pointerdown', e => {
    if (locked || screen !== 'play' || (e.button != null && e.button > 0)) return;
    e.preventDefault();
    Sound.unlock();
    try { scaleEl.setPointerCapture(e.pointerId); } catch (err) { }
    dragging = true; scaleEl.classList.add('dragging'); setMood('drag');
    const p = fromX(e.clientX);
    if (egg.contains(e.target)) grab = p - pos;
    else { grab = 0; egg.style.transition = 'left .16s cubic-bezier(.3,1.3,.5,1)'; setPos(p); setTimeout(() => { egg.style.transition = ''; }, 170); Sound.play('tap'); }
    lastX = e.clientX;
  });
  scaleEl.addEventListener('pointermove', e => {
    if (!dragging) return;
    e.preventDefault();
    setPos(fromX(e.clientX) - grab);
    const dx = e.clientX - lastX; lastX = e.clientX;
    egg.style.setProperty('--lean', clamp(dx * 1.6, -14, 14) + 'deg');
    clearTimeout(leanT); leanT = setTimeout(() => egg.style.setProperty('--lean', '0deg'), 110);
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false; scaleEl.classList.remove('dragging');
    egg.style.setProperty('--lean', '0deg');
    if (!locked) { setMood('idle'); egg.classList.remove('wobble'); void egg.offsetWidth; egg.classList.add('wobble'); save(); Sound.play('plop'); }
  };
  scaleEl.addEventListener('pointerup', endDrag);
  scaleEl.addEventListener('pointercancel', endDrag);
  scaleEl.addEventListener('lostpointercapture', endDrag);
  egg.addEventListener('keydown', e => {
    if (locked) return;
    const big = e.shiftKey ? .05 : .01;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowDown') setPos(pos - big);
    else if (k === 'ArrowRight' || k === 'ArrowUp') setPos(pos + big);
    else if (k === 'Home') setPos(0); else if (k === 'End') setPos(1);
    else if (k === 'Enter') submit(false);
    else return;
    e.preventDefault();
  });
  function setMood(m) { egg.className = egg.className.replace(/mood-\w+/, 'mood-' + m); }

  // ---- submit + reveal ----
  $('lock').addEventListener('click', () => submit(false));
  function submit(auto) {
    if (locked || !S || screen !== 'play') return;
    locked = true; cancelAnimationFrame(raf); endDrag();
    const st = S.rounds[S.i];
    st.pos = pos; st.guessG = G.guessAt(sc, pos); st.pts = G.scoreFor(sc, st.guessG, cur.g); st.auto = !!auto; st.at = Date.now();
    save(); pushSync();
    $('lock').disabled = true;
    if (auto) Sound.play('buzz');
    Sound.play('lockin');
    if (auto) toast('⏰ Time’s up! We locked in where your egg was.');
    reveal(true);
  }
  function placeReveal() {
    const st = S.rounds[S.i], ap = clamp(G.posOf(sc, cur.g), 0, 1), gp = clamp(G.posOf(sc, st.guessG), 0, 1);
    const ans = $('answer'); ans.style.left = (ap * 100) + '%';
    const gap = $('gap'); gap.style.left = (Math.min(ap, gp) * 100) + '%'; gap.style.width = (Math.abs(ap - gp) * 100) + '%';
  }
  function reveal(anim) {
    const st = S.rounds[S.i], v = G.verdict(st.pts), ap = clamp(G.posOf(sc, cur.g), 0, 1);
    setPos(st.pos == null ? .5 : st.pos, true);
    const ans = $('answer');
    ans.innerHTML = `<div class="pole"></div><svg class="star" viewBox="0 0 20 20"><path d="M10 0 L12.5 7 L20 7.5 L14 12 L16 20 L10 15.5 L4 20 L6 12 L0 7.5 L7.5 7Z" fill="#FFD85A" stroke="#30251B" stroke-width="1.6" stroke-linejoin="round"/></svg><div class="gflag${ap > .6 ? ' left' : ''}"></div>`;
    ans.querySelector('.gflag').textContent = G.fmt(sc, cur.g);
    ans.hidden = false; placeReveal(); scaleEl.classList.add('revealed');
    if (!anim) ans.querySelectorAll('*').forEach(n => { n.style.animation = 'none'; });
    // seesaw feedback: balanced when you nail it, tips toward your mistake when you don't
    const ne = (st.guessG - cur.g) / (sc.max - sc.min), dir = Math.sign(ne);
    const tilt = st.pts >= 95 ? 0 : dir * Math.min(9, 2.5 + Math.abs(ne) * 18);
    beam.style.transform = `rotate(${tilt}deg)`;
    if (anim && tilt) setTimeout(() => { if (screen === 'play' && locked) beam.style.transform = `rotate(${(tilt * .35).toFixed(2)}deg)`; }, 1400);
    setMood(v.mood);
    egg.classList.remove('wobble', 'jump', 'dizzy', 'tumble');
    if (anim && !reduced()) {
      void egg.offsetWidth;
      egg.classList.add(v.mood === 'excellent' ? 'jump' : v.mood === 'good' ? 'wobble' : v.mood === 'average' ? 'wobble' : (st.pts < 25 ? 'tumble' : 'dizzy'));
      if (st.pts >= 85) stars(ap);
    }
    // panel
    $('verdict').textContent = v.t;
    $('verdict').style.setProperty('--vc', st.pts >= 85 ? '#FFD85A' : st.pts >= 50 ? '#8BDB54' : '#ED3540');
    $('sGuess').textContent = G.fmt(sc, st.guessG);
    $('sAct').textContent = G.fmt(sc, cur.g);
    $('sOff').textContent = G.fmt(sc, G.offBy(sc, st.guessG, cur.g));
    $('sSrc').textContent = 'Source: ' + cur.src;
    $('next').textContent = S.i >= G.N - 1 ? 'Hatch my egg' : 'Next object';
    $('lock').hidden = true; $('result').hidden = false;
    const before = totalOf(S) - st.pts;
    if (anim) {
      countUp($('plus'), 0, st.pts, '+', ' PTS');
      countUp($('pts'), before, before + st.pts, '', ' PTS');
      // the answer flag drops in, then the verdict sound, then the points tick up
      const at = (ms, n, a) => setTimeout(() => { if (screen === 'play') Sound.play(n, a); }, ms);
      if (st.pts >= 95) { at(250, 'bigcrack'); at(480, 'chime'); }
      else if (st.pts >= 70) { at(250, 'crack'); at(420, 'good'); }
      else if (st.pts >= 50) { at(250, 'crack'); }
      else if (st.pts >= 25) { at(250, 'meh'); }
      else if (st.pts > 0) { at(250, 'bonk'); }
      else { at(250, 'sad'); }
      for (let k = 0, n = Math.min(8, Math.ceil(st.pts / 13)); k < n; k++) at(150 + k * 80, 'coin', k);
      const mini = document.querySelector('.minegg');
      if (st.pts >= 50 && mini && !reduced()) { mini.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(0)' }], { duration: 500 }); }
      setTimeout(() => { if (screen === 'play') $('next').focus({ preventScroll: true }); }, 400);
    } else {
      $('plus').textContent = `+${st.pts} PTS`;
    }
    renderHud();
  }
  function countUp(el, from, to, pre, post) {
    if (reduced() || from === to) { el.textContent = pre + to + post; return; }
    const t0 = performance.now(), dur = 700;
    const f = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = pre + v + post; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function stars(ap) {
    for (let k = 0; k < 8; k++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('class', 'burst');
      s.innerHTML = '<path d="M10 0 L12.5 7 L20 7.5 L14 12 L16 20 L10 15.5 L4 20 L6 12 L0 7.5 L7.5 7Z" fill="#FFD85A" stroke="#30251B" stroke-width="1.6"/>';
      const a = (k / 8) * Math.PI * 2; s.style.left = `calc(${ap * 100}% - 13px)`;
      s.style.setProperty('--bx', Math.cos(a) * 70 + 'px'); s.style.setProperty('--by', (Math.sin(a) * 50 - 30) + 'px');
      track.appendChild(s); setTimeout(() => s.remove(), 1100);
    }
  }
  $('next').addEventListener('click', () => {
    if (!S || !locked || $('next').disabled) return;
    $('next').disabled = true; setTimeout(() => { $('next').disabled = false; }, 350);
    if (S.i >= G.N - 1) return finish();
    S.i++; save(); enterRound(S.i, false);
  });
  $('snd').addEventListener('click', () => { const on = Sound.toggle(); $('snd').textContent = on ? '🔊' : '🔇'; $('snd').setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); });
  $('snd').textContent = Sound.on ? '🔊' : '🔇';

  // ======================= RESULTS =======================
  function finish() {
    S.finished = true; S.i = G.N; save();
    hist[S.day] = { done: true, s: totalOf(S), p: S.rounds.map(r => r.pts), ids: S.ids };
    store.set(HKEY, hist);
    pushSync();
    showResults(true);
  }
  function streak() {
    let n = 0, d = today;
    if (!(hist[d] && hist[d].done)) d = G.addDays(d, -1);
    while (hist[d] && hist[d].done) { n++; d = G.addDays(d, -1); }
    return n;
  }
  let cdTimer = 0;
  async function showResults(fresh) {
    const s = S, total = totalOf(s), pts = s.rounds.map(r => r.pts || 0);
    show('results');
    $('resTitle').textContent = `EGGILLION — DAY #${G.dayNum(s.day)}`;
    $('rankName').textContent = G.rank(total);
    countUp($('tot'), fresh ? 0 : total, total, '', '');
    const ul = $('breakdown'); ul.innerHTML = '';
    s.ids.forEach((id, k) => {
      const r = BY_ID[id], scl = G.scaleFor(r, s.day), st = s.rounds[k];
      const li = document.createElement('li');
      li.innerHTML = ART.svg(r.art) + '<div><b></b><small></small></div><span class="p"></span>';
      li.querySelector('b').textContent = r.name;
      li.querySelector('small').textContent = st.guessG != null ? `You: ${G.fmt(scl, st.guessG)} · Actual: ${G.fmt(scl, r.g)}` : `Actual: ${G.fmt(scl, r.g)}`;
      li.querySelector('.p').textContent = st.pts || 0;
      ul.appendChild(li);
    });
    renderFacts(total);
    // giant egg
    if (fresh && !reduced()) hatchSequence(total); else setEgg(total, true);
    // countdown
    clearInterval(cdTimer);
    const cd = () => {
      const ms = G.msToNextDay(); const t = Math.ceil(ms / 1000);
      $('cd').textContent = [Math.floor(t / 3600), Math.floor(t % 3600 / 60), t % 60].map(v => String(v).padStart(2, '0')).join(':');
      if (G.dayKey() !== today) { clearInterval(cdTimer); $('cd').textContent = 'now!'; toast('🥚 A new egg is ready!'); }
    };
    cd(); cdTimer = setInterval(cd, 1000);
    loadBoard(total);
  }
  async function hatchSequence(total) {
    const final = G.eggStage(total, true);
    setEgg(0, false);
    const steps = 3;
    for (let k = 1; k <= steps; k++) {
      await sleep(k === 1 ? 450 : 520);
      setCracks(Math.round(total * k / steps));
      wobbleEgg(.4 + k * .2); chips(.2 + k * .15); Sound.play('lockin'); scatter(.3);
    }
    await sleep(600);
    setEgg(total, true);
    if (final >= 5) { Sound.play('bigcrack'); setTimeout(() => Sound.play('chirp'), 250); chips(1); scatter(.8); if (final >= 6) setTimeout(() => Sound.play('chime'), 500); }
  }
  let board = null;
  // top 10 finished eggs today (+ you, if you're further down)
  function fillBoard(ol, rows, total, finished) {
    rows = rows.filter(r => r.rounds >= G.N).slice();
    if (finished && !rows.some(r => r.player === me.id)) rows.push({ player: me.id, player_name: me.name, total, rounds: G.N });
    rows.sort((a, b) => b.total - a.total);
    ol.innerHTML = '';
    const myIx = rows.findIndex(r => r.player === me.id);
    rows.slice(0, 10).concat(myIx >= 10 ? [rows[myIx]] : []).forEach(r => {
      const li = document.createElement('li'); if (r.player === me.id) li.className = 'me';
      const sp = document.createElement('span'); sp.textContent = (cleanName(r.player_name) || 'Anonymous egg') + (r.player === me.id ? ' (you)' : '');
      const b = document.createElement('b'); b.textContent = r.total + (r.total >= G.HATCH_AT ? ' 🐣' : ' 🥚');
      li.append(sp, b); ol.appendChild(li);
    });
    return rows.length;
  }
  async function loadHomeBoard(total) {
    const box = $('homeLb');
    if (!SB) { box.hidden = true; return; }
    try {
      await pushSync();
      const { data, error } = await SB.from('weigh_daily').select('player,player_name,total,rounds').eq('day', today).order('total', { ascending: false }).limit(2000);
      if (error) throw error;
      const n = fillBoard($('lbHome'), data || [], total, true);
      $('lbHomeNote').textContent = n ? '' : 'No finished eggs yet today.';
      box.hidden = false;
    } catch (e) { box.hidden = true; }
  }
  function renderFacts(total) {
    const f = $('facts'); f.innerHTML = '';
    const add = t => { const d = document.createElement('div'); d.textContent = t; f.appendChild(d); };
    const sk = streak(); if (sk >= 1) add(`🔥 ${sk}-day streak`);
    if (board) {
      const others = board.filter(r => r.player !== me.id && r.rounds >= G.N);
      const n = others.length + 1;
      if (n >= 2) {
        const rk = others.filter(r => r.total > total).length + 1;
        const beat = others.filter(r => r.total < total).length;
        add(`🏆 #${rk} of ${n.toLocaleString()} players today` + (n >= 5 ? ` · better than ${Math.round(beat / (n - 1) * 100)}%` : ''));
      }
    }
  }
  async function loadBoard(total) {
    const box = $('lbBox');
    if (!SB) { box.hidden = true; return; }
    try {
      await pushSync();
      const { data, error } = await SB.from('weigh_daily').select('player,player_name,total,rounds').eq('day', S.day).order('total', { ascending: false }).limit(2000);
      if (error) throw error;
      board = data || [];
    } catch (e) { board = null; box.hidden = true; return; }
    renderFacts(total);
    box.hidden = false;
    $('nameForm').hidden = !!me.name;
    const nRows = fillBoard($('lb'), board, total, S.finished);
    $('lbNote').textContent = nRows ? '' : 'No finished eggs yet today.';
  }
  $('nameForm').addEventListener('submit', async e => {
    e.preventDefault();
    const v = $('nick').value.trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!v) return $('nick').focus();
    if (!nameOk(v)) { toast('Let’s keep it farm-friendly — try another name 🐔'); return $('nick').focus(); }
    me.name = v; store.set('egg-me', me);
    if (SB) { try { await SB.from('weigh_names').upsert({ player: me.id, day: S.day, name: v }, { onConflict: 'player,day', ignoreDuplicates: true }); } catch (err) { } }
    loadBoard(totalOf(S));
  });
  $('share').addEventListener('click', async () => {
    Sound.play('tap');
    const txt = G.shareText(S.day, S.rounds.map(r => r.pts || 0), SITE);
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (navigator.share && coarse) {
      try { await navigator.share({ text: txt }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(txt); toast('Copied! Paste it in the group chat 🥚'); return; } catch (err) { }
    const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let okc = false; try { okc = document.execCommand('copy'); } catch (err) { }
    ta.remove(); toast(okc ? 'Copied! Paste it in the group chat 🥚' : txt, okc ? 2600 : 8000);
  });
  // easter egg: tiny egg in the grass hatches a chick for Chloe
  (() => {
    const se = $('secretEgg'); if (!se) return;
    const hearts = n => { for (let i = 0; i < n; i++) setTimeout(() => {
      const h = document.createElement('span'); h.className = 'se-heart'; h.textContent = '❤';
      h.style.setProperty('--dx', (Math.random() * 70 - 35).toFixed(0) + 'px');
      se.appendChild(h); setTimeout(() => h.remove(), 1700);
    }, i * 140); };
    se.addEventListener('click', () => {
      Sound.unlock();
      if (se.classList.contains('hatched')) {
        se.classList.remove('boop'); void se.offsetWidth; se.classList.add('boop');
        Sound.play('chirp'); hearts(3); return;
      }
      if (se.classList.contains('cracking')) return;
      se.classList.add('cracking'); Sound.play('crack');
      setTimeout(() => {
        se.classList.remove('cracking'); se.classList.add('hatched');
        se.setAttribute('aria-label', 'A chick that says Chloe Bear, with a heart');
        Sound.play('chirp'); hearts(5);
      }, reduced() ? 0 : 450);
    });
  })();

  $('back').addEventListener('click', () => { clearInterval(cdTimer); show('home'); renderHome(); });
  $('go').addEventListener('click', () => {
    Sound.unlock(); Sound.play('crack');
    today = G.dayKey();
    S = loadState();
    if ((S && S.finished) || (!S && hist[today] && hist[today].done)) {
      if (!S) { toast('You already played today on this device — results are on the scoreboard.'); return; }
      return showResults(false);
    }
    startGame();
  });

  // ======================= BOOT =======================
  setInterval(() => { if (screen === 'home' && G.dayKey() !== today) renderHome(); }, 30000);
  setInterval(() => { if (screen === 'home') { loadPlayerCount(); if (!$('homeLb').hidden) loadHomeBoard(S ? totalOf(S) : 0); } }, 30000);
  try {
    show('home');
    renderHome();
    pushSync();
    // refreshing mid-round drops you straight back into the same round, same clock
    if (S && !S.finished && S.rounds[S.i] && S.rounds[S.i].deadline) startGame();
  } catch (e) {
    console.error(e);
    $('homeNote').textContent = 'Something cracked while loading. Please refresh the page.';
  }
  window.EGG_DEBUG = { get state() { return S; }, G };
})();
