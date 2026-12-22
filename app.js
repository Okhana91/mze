/* მართვა: თარიღი, საათი, ქვეყანა, ასაკი, კითხვები. ორივე 3D ხედი ერთ კანვასზე იხატება. */
{
  const $ = id => document.getElementById(id), T = TEXTS, still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const MON = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  const DAT = ['იანვარს', 'თებერვალს', 'მარტს', 'აპრილს', 'მაისს', 'ივნისს', 'ივლისს', 'აგვისტოს', 'სექტემბერს', 'ოქტომბერს', 'ნოემბერს', 'დეკემბერს'];
  const LINE = ['#9ed5ff', '#86dc68', '#ffd83d', '#ff9c3f'], TINT = ['#d5ebfb', '#cfeeb9', '#ffe57d', '#ffc78e'];          // ზამთარი, გაზაფხული, ზაფხული, შემოდგომა
  const PLAY = 'M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z', STOP = 'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z';
  const today = new Date(), YEAR = today.getFullYear(), N = Sun.daysIn(YEAR), DAY0 = Date.UTC(YEAR, 0, 1);
  const md = d => { const t = new Date(DAY0 + Math.floor(d) * Sun.DAY); return [t.getUTCMonth(), t.getUTCDate()]; };
  const nom = d => { const [m, x] = md(d); return `${x} ${MON[m]}`; }, dat = d => { const [m, x] = md(d); return `${x} ${DAT[m]}`; };
  const clock = h => { const m = Math.round(Sun.mod(h, 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const tick = h => clock(Math.floor(h * 60 + 1e-3) / 60);                                  // ლაივის საათი: წუთი არ მრგვალდება, ხელის საათს ემთხვევა
  const monthStart = m => (Date.UTC(YEAR, m, 1) - DAY0) / Sun.DAY;

  const st = { day: Math.floor((Date.UTC(YEAR, today.getMonth(), today.getDate()) - DAY0) / Sun.DAY), hour: 12, at: 'noon', level: 2, place: 'ge', mode: 'orbit', auto: true, story: null, play: null, live: false, moved: false };
  let sharp = 2, P, year = [], key = {}, asks = [], info, now, tween = null, space, yard, gl, box = {}, booted = false, dirty = true, turns = [];

  /* სეზონი თვის მიხედვით; სამხრეთ ნახევარსფეროში პირიქითაა, ეკვატორთან კი სულ თბილა */
  const seasonOf = (d, p = P) => { const s = Math.floor((md(Sun.mod(d, N))[0] + 1) % 12 / 3); return p.lat < 0 ? (s + 2) % 4 : s; };
  const lineColor = d => T.eq(P) ? LINE[2] : LINE[seasonOf(d)];

  function setPlace(id) {
    P = PLACES.find(p => p.id === id) || PLACES[0]; st.place = P.id; P.off = P.off || Sun.offsets(P.tz, YEAR);
    year = []; for (let d = 0; d < N; d++) year.push(Sun.day(P, YEAR, d));
    key = Sun.keyDays(P, YEAR);
    turns = ['mar', 'jun', 'sep', 'dec'].map((k, i) => { const word = i % 2 ? 'ნაბუნიობა' : 'ბუნიობა', name = T.turn(P, i); return { day: key[k], lam: i * 90, date: nom(key[k]), solstice: i % 2 === 1, word, name, full: name + (i % 2 ? ' (მზებუდობა)' : '') }; });
    // დღეები, როცა შუადღის მზე თავზეა ყველაზე ახლოს (ცხელი სარტყლისთვის)
    const peaks = []; for (let d = 0; d < N; d++) { const a = year[d].noonAlt; if (a > 89 && a >= year[(d + N - 1) % N].noonAlt && a > year[(d + 1) % N].noonAlt) peaks.push(d); }
    asks = T.questions({ p: P, key, on: d => year[Math.floor(d)], dat, nom, zenith: peaks.length > 1 ? peaks : [peaks[0] ?? key.jun, peaks[0] ?? key.jun] });
    space.setPlace(P, YEAR, lineColor); yard.drawRing(P, year);
    $('mode').lastElementChild.textContent = P.name; $('place').value = P.id;
    if (st.story) st.story = asks.find(a => a.id === st.story.id) || null;
    drawAsk(); drawTracks(); measure(); layout(); dirty = true;
  }

  /* ---------- ხაზები ---------- */
  function drawTracks() {
    const names = [], seg = i => { const a = i === 0 ? 0 : monthStart(i * 3 - 1), b = i === 4 ? N : monthStart(i * 3 + 2); return [a, b]; };
    if (T.eq(P)) names.push('<button style="left:0;width:100%" data-d="15">აქ მთელი წელი თბილა</button>');
    else for (let i = 0; i < 5; i++) { const [a, b] = seg(i), mid = [14, 104, 195, 292, N - 10][i], t = T.SEASON[seasonOf(mid)]; names.push(`<button style="left:${a / N * 100}%;width:${(b - a) / N * 100}%" data-d="${mid}" ${i === 4 ? `aria-label="${t}, დეკემბერი"` : ''}>${i === 4 ? '' : t}</button>`); }
    $('seasons').innerHTML = names.join('');
    const g = []; for (let i = 0; i < 5; i++) { const [a, b] = seg(i), c = T.eq(P) ? LINE[2] : LINE[seasonOf((a + b) / 2)], e = 1.6; g.push(`${c} ${i ? a / N * 100 + e : 0}%`, `${c} ${i < 4 ? b / N * 100 - e : 100}%`); }
    $('yearBar').style.backgroundImage = `linear-gradient(90deg,${g.join(',')})`;
    $('months').innerHTML = MON.map((m, i) => `<span style="left:${(monthStart(i) + monthStart(i + 1)) / 2 / N * 100}%">${m.slice(0, 3)}</span>`).join('');
    // ბუნიობა და ნაბუნიობა წლის ხაზზე: ნიშანი ზუსტ დღეზე და წარწერა თვეების ქვეშ
    const at = t => `style="left:${(t.day / (N - 1) * 100).toFixed(2)}%"`, tk = $('keys'), tw = $('turns');
    if (tk) tk.innerHTML = turns.map(t => `<i ${at(t)}></i>`).join('') + '<i class="now"></i>'; nowMarks();
    if (tw) tw.innerHTML = turns.map(t => `<button ${at(t)} data-d="${t.day}" title="${t.full}, ${t.date}" aria-label="${t.full}, ${t.date}">${t.word}</button>`).join('');
  }
  const SKYBAR = [[-18, [16, 27, 66]], [-6, [58, 66, 122]], [-1, [255, 150, 92]], [6, [255, 214, 120]], [25, [150, 212, 250]], [70, [92, 182, 246]]];
  function dayBar() {
    const out = []; for (let i = 0; i <= 60; i++) { const a = Sun.at(P, YEAR, st.day, i / 60 * 24).alt; let k = 1; while (k < SKYBAR.length - 1 && a > SKYBAR[k][0]) k++; const [x, c] = SKYBAR[k - 1], [y, e] = SKYBAR[k], t = U.clamp((a - x) / (y - x)); out.push(`rgb(${c.map((v, j) => Math.round(U.lerp(v, e[j], t))).join(' ')}) ${(i / 60 * 100).toFixed(1)}%`); }
    $('dayBar').style.backgroundImage = `linear-gradient(90deg,${out.join(',')})`;
  }

  /* ---------- კითხვები და ტექსტი ---------- */
  function drawAsk() { $('ask').innerHTML = asks.map(a => `<button data-id="${a.id}" aria-pressed="${st.story?.id === a.id}">${a.q}</button>`).join(''); }
  const about = d => ({ p: P, lv: st.level, info: year[d], si: seasonOf(d), day: d, key });
  const words = d => st.story ? [st.story.q, st.story.a[st.level - 1]] : st.live && d == null ? liveWords() : T.now(about(d ?? Math.floor(st.day)));
  function liveWords(h = st.hour, d = Math.floor(st.day)) { const i = year[d], n = !i.polar && h < i.rise ? i : year[(d + 1) % N]; return T.live({ ...about(d), hour: h, hm: tick(h), clock, a: Sun.at(P, YEAR, d, h), next: n.polar ? null : { h: n.rise, az: n.riseAz } }); }
  function measure() {                                                  // ტექსტისთვის წინასწარ ვტოვებთ ადგილს, რომ ეკრანი არ ხტოდეს
    const s = $('say'), h = s.querySelector('h2'), p = s.querySelector('p'), keep = [h.textContent, p.textContent]; s.style.minHeight = ''; s.className = st.level === 1 ? 'big' : '';
    let m = 0; const old = st.story; const see = w => { h.textContent = w[0]; p.textContent = w[1]; m = Math.max(m, s.offsetHeight); };
    for (const a of asks) { st.story = a; see(words()); } st.story = null; for (const d of [14, 104, 195, 292, key.mar, key.jun, key.dec]) see(words(d)); for (const h of [7, 10, 16, 23]) see(liveWords(h, 14)); st.story = old;
    [h.textContent, p.textContent] = keep; s.style.minHeight = stacked() ? '' : m + 'px'; arrows();
  }
  function arrows() { const a = $('ask'), over = a.scrollWidth - a.clientWidth > 4 && !stacked(); $('askNext').hidden = !over || a.scrollLeft > a.scrollWidth - a.clientWidth - 8; $('askPrev').hidden = !over || a.scrollLeft < 8; }
  let said = 0;
  function speak(t) {
    if (st.play === 'year' && t - said < 140) return; said = t; const w = words(), s = $('say'), h = s.querySelector('h2'), p = s.querySelector('p'), a = st.play ? 'off' : 'polite';
    if (s.getAttribute('aria-live') !== a) s.setAttribute('aria-live', a);
    if (h.textContent !== w[0]) { h.textContent = w[0]; s.scrollTop = 0; } if (p.textContent !== w[1]) p.textContent = w[1];
  }

  /* ---------- რას აჩვენებს ეკრანი ---------- */
  const noonSide = () => P.lat < 0 ? 0 : 180;
  function look() {                                                    // ეზო იმ მხარეს ბრუნდება, საითაც უნდა ვიყურებოდეთ
    const g = st.story?.go; const i = year[Math.floor(st.story?.go.day ?? st.day)], n = (a, c) => c + (a == null ? 0 : (a - c) * .3);
    yard.face(g?.look ?? (st.at === 'rise' ? n(i.riseAz, 90) : st.at === 'set' ? n(i.setAz, 270) : noonSide()), g?.up ?? 0);
  }
  function setMode(m, user) { st.mode = m; if (user) st.auto = false; space.go(m, still ? .01 : 1.6); marks(); }
  function endStory() { if (st.story) { st.story = null; marks(); } }
  function play(what) {
    st.live = false; st.play = st.play === what ? null : what; tween = null;
    if (st.play === 'year') { if (!st.at && now.alt < 6) st.at = 'noon'; if (st.auto) setMode(st.at === 'rise' || st.at === 'set' ? 'above' : 'orbit'); look(); }
    if (st.play === 'day') { endStory(); if (st.at === 'noon' && !info.polar) st.hour = info.rise - 1; st.at = ''; if (st.auto) setMode('side'); look(); }
    st.moved = true; marks();
  }
  function toDay(d, sec, ahead) { const from = st.day, diff = ahead ? Sun.mod(d - from, N) : U.wrap(d - from, N); tween = { from, diff, t: 0, T: still ? .01 : sec ?? U.clamp(.9 + Math.abs(diff) / 95, 1, 2.8) }; }
  /* ლაივი: დღევანდელი დღე და ახლანდელი საათი არჩეულ ქვეყანაში; ჩართული რჩება, სანამ თარიღს ან საათს არ შეცვლი */
  function nowHere() { const x = (Date.now() - DAY0) / Sun.DAY, y = x + P.off[U.clamp(Math.floor(x), 0, N - 1)] / 24, d = Math.floor(y); return { day: Sun.mod(d, N), hour: (y - d) * 24 }; }
  function live() {
    if (st.live) { st.live = false; marks(); return; }
    st.story = null; st.play = null; tween = null; swing = -1; st.at = ''; st.live = st.auto = st.moved = true; const n = nowHere(); if (Math.floor(st.day) !== n.day) toDay(n.day); setMode('side'); look(); marks();
  }
  function nowMarks() { const n = nowHere(), put = (id, v) => { const e = $(id)?.querySelector('.now'); if (e) e.style.left = v.toFixed(2) + '%'; }; put('keys', n.day / (N - 1) * 100); put('keysDay', n.hour / 24 * 100); }
  function event(name) { endStory(); st.live = false; st.play = null; st.at = name; st.auto = true; setMode(name === 'noon' ? 'side' : 'above'); look(); marks(); }
  function ask(id) {
    const a = asks.find(x => x.id === id); if (st.story === a) { st.story = null; st.play = null; look(); marks(); return; }
    st.story = a; st.play = null; st.live = false; st.auto = true; swing = 0; const g = a.go;
    if (g.hour != null) { st.at = ''; st.hour = Sun.mod(year[g.day].noon - 12, 24); } else if (g.at) st.at = g.at;
    setMode(g.mode); if (g.day != null) toDay(g.day); if (g.play) st.play = g.play; look(); marks();
    if (stacked()) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });              // ტელეფონზე ორივე ხედი ჩანს, ახსნა კი ქვემოდან ამოდის
  }
  function marks() {
    for (const [id, v] of [['mode', st.mode], ['level', String(st.level)]]) for (const b of $(id).children) { const on = b.dataset.v === v; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
    for (const [id, v] of [['evRise', 'rise'], ['evNoon', 'noon'], ['evSet', 'set']]) $(id).setAttribute('aria-pressed', st.at === v);
    for (const b of $('ask').children) b.setAttribute('aria-pressed', st.story?.id === b.dataset.id);
    for (const [id, v, t] of [['playYear', 'year', 'წელიწადი'], ['playDay', 'day', 'ერთი დღე']]) { const on = st.play === v, b = $(id); b.querySelector('path').setAttribute('d', on ? STOP : PLAY); b.setAttribute('aria-label', on ? `გაჩერება: ${t}` : `გაშვება: ${t}`); b.title = on ? 'გაჩერება' : 'გაშვება'; }
    $('live')?.setAttribute('aria-pressed', st.live); document.body.classList.toggle('story', !!st.story); dirty = true;
  }

  /* ---------- ზომები ---------- */
  const stacked = () => innerWidth < 620;
  function layout() {
    const S = $('stage').getBoundingClientRect(), rel = e => { const r = e.getBoundingClientRect(); return { x: r.left - S.left, y: r.top - S.top, w: r.width, h: r.height, b: r.bottom - S.top }; };
    const a = rel($('space')), b = rel($('yard')), small = stacked(); if (S.width < 2 || S.height < 2) return;
    const head = small ? rel($('space').querySelector('.top')) : rel($('opts')), mode = rel($('mode')), ev = rel($('events')), when = rel($('when'));
    document.body.style.setProperty('--sheet', Math.round(innerHeight - S.height) + 'px');
    box = { W: S.width, H: S.height, a, b }; gl.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); gl.setSize(S.width, S.height, false);
    const wideA = a.w / a.h > 1.55 && !small;
    space.size(a.w, a.h, { t: (wideA ? head.b * .55 : head.b) - a.y + (small ? 12 : 4), b: a.y + a.h - mode.y + 2, l: 10, r: 10 });
    const roomy = b.w / b.h > 1.02;
    yard.size(b.w, b.h, { t: roomy ? 34 : small ? 20 : Math.min(when.b - b.y + 14, b.h * .24), b: b.y + b.h - ev.y + (small ? 0 : 6), l: small ? 8 : 16, r: small ? 8 : 16, head: when.b - b.y }, { x: small ? 0 : 1, y: small ? 1 : 0 });
    yard.px(b.h * gl.getPixelRatio() / (2 * Math.tan(14 * Math.PI / 180)));
    seen = ''; if (booted) step(0, performance.now());
  }

  /* ---------- ყოველი კადრი ---------- */
  let last = 0, wide = '', seen = '', barDay = -1, swing = -1;
  const cut3 = s => box.b.w > 600 ? s : s.replace(/([ა-ჰ]{3})[ა-ჰ]*$/, '$1');                 // ვიწრო ეკრანზე „20 მარტი“ → „20 მარ“
  function step(dt, t) {
    // „რატომ ცივა ზამთარში“: ზამთრიდან ზაფხულამდე და უკან, სანამ ვინმე ხაზს არ შეეხება
    if (st.story?.go.to != null && swing >= 0 && !tween && !st.play && !still) { swing += dt; if (swing > 2.8) { const g = st.story.go; swing = 0; toDay(Math.abs(U.wrap(st.day - g.day, N)) < 3 ? g.to : g.day, 5, true); } }
    if (st.play === 'year') { let v = 13; for (const d of Object.values(key)) v *= 1 - .72 * Math.exp(-((U.wrap(st.day - d, N) / 4.5) ** 2)); if (!tween) st.day = Sun.mod(st.day + v * dt, N); }
    if (tween) { tween.t += dt; const k = U.clamp(tween.t / tween.T), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; st.day = Sun.mod(tween.from + tween.diff * e, N); if (k >= 1) tween = null; }
    info = Sun.day(P, YEAR, st.day);
    if (st.play === 'day') st.hour = Sun.mod(st.hour + dt * (now && now.alt < -9 ? 3.2 : 1.15), 24);
    else if (st.live) { const n = nowHere(), d = U.wrap(n.hour - st.hour, 24); if (!tween) st.day = n.day; st.hour = Sun.mod(st.hour + d * (still || !booted || Math.abs(d) < .01 ? 1 : 1 - Math.exp(-dt * 4)), 24); }
    else if (st.at) { const h = st.at === 'noon' || info.polar ? info.noon : info[st.at], d = U.wrap(h - st.hour, 24); st.hour = Sun.mod(st.hour + d * (still || !booted ? 1 : 1 - Math.exp(-dt * 6)), 24); }
    now = Sun.at(P, YEAR, st.day, st.hour);
    const g = st.story?.go, d = Math.floor(st.day), s = { ...now, live: st.live, flip: st.live && U.wrap(now.H, 360) > 0, day: st.day, month: md(st.day)[0], level: st.level, info, place: P, still, anchor: info.polar ? '' : st.at, beam: !!g?.beam, zenith: !!g?.zenith, angle: !!g?.angle, tip: !st.moved, touch, date: nom(d),
      altText: st.at === 'noon' ? (st.level === 3 ? T.deg(T.noon(P, info.dec).alt) : T.d0(T.noon(P, info.dec).alt)) : T.d0(now.alt), turns, names: box.b.w > 480 ? { jun: `ნაბუნიობა: ${nom(key.jun)}`, eq: `ბუნიობა: ${cut3(nom(key.mar))}, ${cut3(nom(key.sep))}`, dec: `ნაბუნიობა: ${nom(key.dec)}` } : { jun: 'ნაბუნიობა: ივნ', eq: 'ბუნიობა: მარ, სექ', dec: 'ნაბუნიობა: დეკ' } };
    space.update(s, dt); yard.update(s, dt);
    gl.clear(); for (const [v, b] of [[space, box.a], [yard, box.b]]) { gl.setViewport(b.x, box.H - b.b, b.w, b.h); gl.setScissor(b.x, box.H - b.b, b.w, b.h); gl.render(v.scene, v.cam); }
    ui(d, t);
  }
  function ui(d, t) {
    const y = $('year'), h = $('hour'); if (document.activeElement !== y || st.play || tween) y.value = st.day; else if (Math.abs(y.value - st.day) > .3) y.value = st.day; h.value = st.hour;
    const D = year[d], hm = st.live ? tick(st.hour) : clock(st.hour), k = [d, hm, st.level, P.id, st.at, st.live].join();
    if (k !== seen) {
      seen = k; const si = seasonOf(d); $('date').textContent = nom(d); $('sub').textContent = `${turns.find(t => t.day === d)?.name || (T.eq(P) ? 'თბილა მთელი წელი' : T.SEASON[si])}${st.level > 1 || st.live ? ', ' + hm : ''}${box.b?.w > 480 ? ', ' + P.city : ''}`;
      y.setAttribute('aria-valuetext', nom(d)); h.setAttribute('aria-valuetext', hm);
      const put = (id, a, b, off) => { const e = $(id), [x, z] = [e.querySelector('b span'), e.lastElementChild]; if (x.textContent !== a) x.textContent = a; if (z.textContent !== b) z.textContent = b; e.disabled = !!off; };
      const tm = v => st.level > 1 ? ' ' + clock(v) : '', az = v => T.side(v) + (st.level === 3 ? `, ${T.d0(v)}` : '');
      if (D.polar) { put('evRise', D.polar === 'day' ? 'არ ჩადის' : 'არ ამოდის', D.polar === 'day' ? 'პოლარული დღე' : 'პოლარული ღამე', 1); put('evSet', D.polar === 'day' ? 'არ ჩადის' : 'არ ამოდის', D.polar === 'day' ? 'პოლარული დღე' : 'პოლარული ღამე', 1); }
      else { put('evRise', 'ამოდის' + tm(D.rise), az(D.riseAz)); put('evSet', 'ჩადის' + tm(D.set), az(D.setAz)); }
      put('evNoon', 'შუადღე' + tm(D.noon), D.polar && st.level < 3 ? (D.polar === 'day' ? 'მზე სულ ჩანს' : 'მზე არ ჩანს') : st.level === 1 ? 'ყველაზე მაღლა' : st.level === 2 ? `დღე ${T.lenS(D.len)}` : `სიმაღლე ${D.noonAlt < 0 ? '−' : ''}${T.deg(T.noon(P, D.dec).alt)}`);
      for (const b of $('seasons').children) b.setAttribute('aria-pressed', !T.eq(P) && b.textContent === T.SEASON[si]);
      const long = [$('date').textContent.length, $('sub').textContent.length, box.W, box.H].join();             // თარიღის ზომა, რომ ეზოს წარწერები არ დაეფაროს
      if (st.live) nowMarks();
      if (long !== wide) { wide = long; const q = $('when').getBoundingClientRect(), o = $('yard').getBoundingClientRect(); yard.head([q, !stacked() && $('live')?.getBoundingClientRect()].filter(Boolean).map(q => ({ x: q.left - o.left + q.width / 2, y: q.top - o.top + q.height / 2, w: q.width, h: q.height }))); }
      for (const b of $('turns')?.children || []) b.setAttribute('aria-pressed', +b.dataset.d === d);
      dirty = true;
    }
    if (Math.abs(barDay - st.day) > .8 || barDay < 0 || dirty) { barDay = st.day; dayBar(); tint(); }
    if (dirty) { speak(t); if (st.play !== 'year' || said === t) dirty = false; }
  }
  const tc = new THREE.Color(), ta = new THREE.Color();
  function tint() {
    let r = 0, g = 0, b = 0, n = 0; for (let k = -14; k <= 14; k += 4) { ta.set(T.eq(P) ? TINT[2] : TINT[seasonOf(st.day + k)]); r += ta.r; g += ta.g; b += ta.b; n++; } tc.setRGB(r / n, g / n, b / n);
    document.documentElement.style.setProperty('--tint', '#' + tc.getHexString()); $('when').style.color = now.alt < -3 ? '#fff' : '#12253f';
  }
  let slow = 0;
  function frame(t) {
    const dt = (t - last) / 1000 || .016; last = t; requestAnimationFrame(frame); if (APP.hold) return;
    step(Math.min(.12, dt), t);
    slow = dt > .034 && dt < .5 ? slow + 1 : Math.max(0, slow - 2);                    // სუსტ ტელეფონზე სიმკვეთრეს ვამცირებთ, რომ მოძრაობა გლუვი დარჩეს
    if (slow > 50 && sharp > 1) { sharp = Math.max(1, sharp * .78); slow = 0; layout(); }
  }

  /* ---------- ღილაკები და თითი ---------- */
  function wire() {
    $('year').max = N - 1; $('place').innerHTML = PLACES.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    $('place').onchange = e => { setPlace(e.target.value); if (st.story) { const id = st.story.id; st.story = null; ask(id); } else look(); marks(); };
    const seg = (id, f) => { $(id).onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.v); }; $(id).onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); const l = [...$(id).children], b = l[(l.indexOf(document.activeElement) + k + l.length) % l.length]; b.focus(); f(b.dataset.v); }; };
    seg('mode', v => { setMode(v, true); });
    seg('level', v => { st.level = +v; try { localStorage.setItem('sun-age', v); } catch { } measure(); layout(); marks(); });
    $('playYear').onclick = () => { if (st.story && !st.story.go.play && !st.story.go.beam) endStory(); play('year'); }; $('playDay').onclick = () => play('day');
    $('evRise').onclick = () => event('rise'); $('evNoon').onclick = () => event('noon'); $('evSet').onclick = () => event('set');
    $('ask').onclick = e => { const b = e.target.closest('button'); if (b) ask(b.dataset.id); };
    const turn = k => { const i = asks.indexOf(st.story), n = asks[(i + k + asks.length) % asks.length]; ask(n.id); }; $('stepNext').onclick = () => turn(1); $('stepPrev').onclick = () => turn(-1); $('stepOff').onclick = () => ask(st.story.id);
    $('ask').addEventListener('scroll', arrows, { passive: true }); for (const [id, s] of [['askNext', 1], ['askPrev', -1]]) $(id).onclick = () => $('ask').scrollBy({ left: s * $('ask').clientWidth * .7, behavior: still ? 'auto' : 'smooth' });
    if ($('live')) $('live').onclick = live; setInterval(nowMarks, 15000);
    const freeYear = () => { st.live = false; tween = null; swing = -1; st.play = null; st.moved = true; if (st.story && st.story.go.day != null && !st.story.go.beam && !st.story.go.zenith && Math.abs(U.wrap(st.day - st.story.go.day, N)) > 20) endStory(); if (!st.at && now.alt < 4) st.at = 'noon'; if (st.auto && !st.story) { const m = st.at === 'rise' || st.at === 'set' ? 'above' : 'orbit'; if (m !== st.mode) { setMode(m); look(); } } marks(); };
    for (const id of ['seasons', 'turns']) if ($(id)) $(id).onclick = e => { const b = e.target.closest('button'); if (b) { st.story = null; freeYear(); toDay(+b.dataset.d); } };
    $('year').oninput = e => { st.day = Math.min(N - .01, +e.target.value); freeYear(); };
    $('year').onkeydown = e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key]; if (k) { e.preventDefault(); st.day = Sun.mod(Math.floor(st.day) + k, N); freeYear(); } };
    const freeHour = () => { st.live = false; st.play = null; endStory(); const was = st.at; st.at = ''; st.moved = true; if (st.auto && st.mode !== 'side') setMode('side'); if (was === 'rise' || was === 'set') look(); marks(); };
    $('hour').oninput = e => { st.hour = Math.min(23.98, +e.target.value); freeHour(); };
    $('hour').onkeydown = e => { const k = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25, PageUp: 2, PageDown: -2 }[e.key]; if (k) { e.preventDefault(); st.hour = Sun.mod(st.hour + k, 24); freeHour(); } };

    for (const [id, v] of [['space', () => space], ['yard', () => yard]]) {
      const el = $(id), on = new Map(); let grab = false, gap = 0; const xy = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; on.set(e.pointerId, xy(e)); el.setPointerCapture(e.pointerId); grab = on.size === 1 && id === 'space' && space.hit(...xy(e)); });
      el.addEventListener('pointermove', e => {
        const o = on.get(e.pointerId); if (!o) return; const p = xy(e), dx = p[0] - o[0], dy = p[1] - o[1]; on.set(e.pointerId, p);
        if (on.size === 2) { const [a, b] = [...on.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) v().zoom(g / gap); gap = g; return; }
        if (grab) { const l = space.lamAt(...p); if (l != null) { let best = 0, bd = 999; for (let d = 0; d < N; d++) { const x = Math.abs(U.wrap(year[d].lam - l, 360)); if (x < bd) { bd = x; best = d; } } const f = U.wrap(l - year[best].lam, 360) / .9856; st.day = Sun.mod(best + f, N); freeYear(); } } else v().turn(dx, dy);
      });
      const up = e => { on.delete(e.pointerId); gap = 0; if (!on.size) grab = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('touchstart', e => { const t = e.touches[0]; if (e.touches.length > 1 || (id === 'space' && !e.target.closest('button') && space.hit(...xy(t)))) e.preventDefault(); }, { passive: false });
      el.addEventListener('wheel', e => { if (stacked() || document.documentElement.scrollHeight > innerHeight + 2 && !e.ctrlKey) return; e.preventDefault(); v().zoom(Math.exp(-e.deltaY * .0012)); }, { passive: false });
      el.addEventListener('dblclick', e => { if (!e.target.closest('button')) v().reset(); });
    }
    new ResizeObserver(() => { layout(); }).observe($('stage')); let rw = innerWidth; addEventListener('resize', () => { if (rw !== innerWidth) { rw = innerWidth; measure(); } layout(); });
    document.fonts?.ready.then(() => { measure(); space.stale(); yard.stale(); layout(); });
  }

  /* ---------- ჩატვირთვა ---------- */
  const share = [.03, 0, 0], bar = () => $('wait').querySelector('i').style.setProperty('--p', Math.round(U.clamp(share[0] + share[1] * .55 + share[2] * .42) * 100) + '%');
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  async function picture(url, size, k) {
    try { const r = await fetch(url), rd = r.body.getReader(), parts = []; if (!r.ok) throw 0; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; share[k] = Math.min(1, n / size); bar(); } return await img(URL.createObjectURL(new Blob(parts, { type: 'image/jpeg' }))); }
    catch { return img(url); }
  }
  async function start(saved) {
    try { const v = +localStorage.getItem('sun-age'); if (v >= 1 && v <= 3) st.level = v; } catch { }
    if (saved?.place) { Object.assign(st, { day: saved.day, hour: saved.hour, at: saved.at, level: saved.level, place: saved.place, mode: saved.mode, auto: saved.auto, moved: true }); }
    try { gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch { $('waitText').textContent = 'ამ მოწყობილობაზე 3D ვერ იხსნება. სცადე Chrome ან Safari სხვა მოწყობილობაზე.'; $('wait').querySelector('i').remove(); return; }
    gl.autoClear = false; gl.setScissorTest(true); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    let pics; try { const [a, b] = await Promise.all([picture('earth-day.jpg', 805026, 1), picture('earth-more.jpg', 616587, 2)]); pics = { day: a, more: b }; } catch { $('waitText').textContent = 'დედამიწის სურათი ვერ ჩაიტვირთა. შეამოწმე ინტერნეტი და განაახლე გვერდი.'; return; }
    space = makeSpace(pics, $('spaceLabels')); yard = makeYard($('yardLabels'));
    wire(); setPlace(st.place); marks(); layout();
    $('note').textContent = `მზის მიმართულება, სიმაღლე და დრო გამოთვლილია ${YEAR} წლისთვის, არჩეული ქვეყნის ერთი ქალაქისთვის (საქართველოში თბილისი). ზომები, მანძილები, თოვლი და ბუნება პირობითია. დედამიწის რუკა: Natural Earth, ღამის განათება: NASA.`;
    yard.face(noonSide(), 0, true); space.jump(st.mode);
    step(.016, 0); gl.compile(space.scene, space.cam); gl.compile(yard.scene, yard.cam);
    booted = true; $('wait').style.opacity = 0; setTimeout(() => $('wait').remove(), still ? 0 : 750);
    if (!still && !saved?.place) { space.jump('above'); setTimeout(() => { if (st.mode === 'orbit') { space.go('orbit', 3.4); } }, 1100); }                 // ჯერ ქვეყანა ახლოდან, მერე მთელი ორბიტა
    requestAnimationFrame(frame);
  }
  window.APP = { st, step: (dt = .016) => step(dt, performance.now()), hold: false, ask, event, setPlace, setMode, play, toDay, layout, year: () => year, key: () => key, asks: () => asks, now: () => now, words, marks, space: () => space, yard: () => yard };
    if (typeof THREE === 'undefined') $('waitText').textContent = 'გვერდი ბოლომდე ვერ ჩაიტვირთა. შეამოწმე ინტერნეტი და განაახლე.';
  else start();
}
