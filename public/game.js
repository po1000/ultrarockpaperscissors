(() => {
  const R = window.UltraRPS;
  const M = window.UltraMatch;
  const { THROWS, ORDER, NUKE, beatenBy } = R;
  const { WORD_MS, SHOOT_MS, RESULT_MS } = M.TIMING;

  const $ = (sel) => document.querySelector(sel);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const info = (id) => (id === 'nuke' ? NUKE : THROWS[id]);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id, title) => `<img class="ico" src="${info(id).icon}" alt="${title ? esc(info(id).name) : ''}"${title ? ` title="${esc(title)}"` : ''}>`;
  const label = (id) => `${icon(id)}<b>${info(id).name}</b>`;
  const icons = (ids, why) => ids.map((id) => icon(id, why ? why(id) : info(id).name)).join('');
  const NUKE_ICO = icon('nuke');
  /** Put an object's picture (or the waiting fist, or "no pick") in a bubble. */
  function setBubble(node, what) {
    if (what === 'fist') node.innerHTML = '<img src="icons/fist.svg" alt="Waiting">';
    else if (!what) node.innerHTML = '<span class="zzz" aria-label="No pick">💤</span>';
    else node.innerHTML = `<img src="${info(what).icon}" alt="${info(what).name}">`;
  }
  const names = (ids) => ids.map((id) => THROWS[id].name).join(', ');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  /* ---------- Saved settings ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem('urps-' + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
    },
    set(key, value) { try { localStorage.setItem('urps-' + key, JSON.stringify(value)); } catch { /* private mode */ } },
  };
  const LEVELS = {
    easy:   { miss: 0.12, counter: 0,    delay: [700, 1750], nuke: 0.25 },
    medium: { miss: 0.03, counter: 0.35, delay: [400, 1300], nuke: 0.45 },
    hard:   { miss: 0,    counter: 0.65, delay: [250, 900],  nuke: 0.6 },
  };
  const settings = {
    target: M.clampTarget(store.get('target', 5)),
    level: LEVELS[store.get('level')] ? store.get('level') : 'medium',
    hints: store.get('hints', true) !== false,
    name: String(store.get('name', '') || ''),
  };

  const el = {
    app: $('#app'),
    start: $('#screen-start'),
    game: $('#screen-game'),
    arena: $('#arena'),
    choices: $('#choices'),
    nuke: $('#btn-nuke'),
    nukeName: $('#nuke-name'),
    nukeNote: $('#nuke-note'),
    word: $('#word'),
    result: $('#result'),
    bar: $('#shoot-bar'),
    hint: $('#hint'),
    vs: $('#vs'),
    pickYou: $('#pick-you'),
    pickThem: $('#pick-them'),
    scoreYou: $('#score-you'),
    scoreThem: $('#score-them'),
    nameYou: $('#name-you'),
    nameThem: $('#name-them'),
    streakYou: $('#streak-you'),
    streakThem: $('#streak-them'),
    toast: $('#toast'),
    flash: $('#flash'),
  };

  /* ---------- Object buttons ---------- */
  ORDER.forEach((id, i) => {
    const t = THROWS[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice';
    b.dataset.id = id;
    b.disabled = true;
    b.style.setProperty('--tint', t.color);
    b.setAttribute('aria-label', `${t.name} (key ${i + 1}). Beats ${names(t.beats)}. Loses to ${names(beatenBy(id))}.`);
    b.innerHTML = `<span class="key" aria-hidden="true">${i + 1}</span><span class="e" aria-hidden="true"><img src="${t.icon}" alt=""></span><span class="n">${t.name}</span>`;
    b.addEventListener('click', () => choose(id));
    b.addEventListener('mouseenter', () => showHint(id));
    b.addEventListener('focus', () => showHint(id));
    b.addEventListener('mouseleave', clearHint);
    b.addEventListener('blur', clearHint);
    el.choices.append(b);
  });
  el.nuke.addEventListener('click', () => choose('nuke'));
  el.nuke.addEventListener('mouseenter', () => showHint('nuke'));
  el.nuke.addEventListener('mouseleave', clearHint);

  /* ---------- Hints ---------- */
  const hintsToggle = $('#hints-toggle');
  hintsToggle.checked = settings.hints;
  hintsToggle.addEventListener('change', () => {
    settings.hints = hintsToggle.checked;
    store.set('hints', settings.hints);
    clearHint();
  });
  const touch = matchMedia('(hover: none)').matches;
  const defaultHint = () => (!settings.hints ? '' : touch ? 'Tap ? to see who beats who.' : 'Hover an object to see what it beats.');
  function showHint(id) {
    if (!settings.hints) return;
    if (id === 'nuke') { el.hint.innerHTML = `${NUKE_ICO} Nuke beats everything. Every 3 wins in a row earns another.`; return; }
    el.hint.innerHTML = `${icon(id)} beats ${icons(THROWS[id].beats)} <span class="sep">·</span> loses to ${icons(beatenBy(id))}`;
  }
  function clearHint() { el.hint.textContent = defaultHint(); }
  clearHint();

  /* ---------- "Who beats who" list ---------- */
  const mu = $('#matchups');
  ORDER.forEach((id) => {
    const t = THROWS[id];
    const row = document.createElement('div');
    row.className = 'mu';
    row.style.setProperty('--tint', t.color);
    const why = (w, l) => R.describe(w, l, THROWS[w].name, THROWS[l].name);
    row.innerHTML = `
      <span class="self"><span class="swatch"><img src="${t.icon}" alt=""></span>${t.name}</span>
      <span class="col"><span class="tag">Beats</span><span class="ems">${icons(t.beats, (l) => why(id, l))}</span></span>
      <span class="col"><span class="tag">Loses to</span><span class="ems">${icons(beatenBy(id), (w) => why(w, id))}</span></span>`;
    mu.append(row);
  });
  const special = document.createElement('div');
  special.className = 'mu special';
  special.innerHTML = `<span class="self"><span class="swatch"><img src="${NUKE.icon}" alt=""></span>Nuke Bomb</span><span class="col"><span class="tag">Beats</span>Everything! Earn one for every 3 wins in a row.</span>`;
  mu.append(special);

  /* ---------- Start screen settings ---------- */
  const slider = $('#target');
  function showTarget() {
    slider.value = settings.target;
    $('#target-value').textContent = settings.target;
    $('#target-note').hidden = M.nukeOn(settings.target);
    const pct = ((settings.target - M.MIN_TARGET) / (M.MAX_TARGET - M.MIN_TARGET)) * 100;
    slider.style.setProperty('--fill', `${pct}%`);
    document.querySelectorAll('.friend-target').forEach((n) => { n.textContent = settings.target; });
  }
  slider.addEventListener('input', () => {
    settings.target = M.clampTarget(slider.value);
    store.set('target', settings.target);
    showTarget();
  });
  showTarget();

  function showLevel() {
    document.querySelectorAll('[data-level]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.level === settings.level)));
  }
  document.querySelectorAll('[data-level]').forEach((chip) => {
    chip.addEventListener('click', () => {
      settings.level = chip.dataset.level;
      store.set('level', settings.level);
      showLevel();
    });
  });
  showLevel();

  function showScreen(name) {
    el.start.hidden = name !== 'start';
    el.game.hidden = name !== 'game';
    el.app.classList.toggle('in-game', name === 'game');
  }

  /* ---------- What the board shows ---------- */
  const blank = () => ({ score: 0, streak: 0, nukes: 0 });
  const view = { mode: 'bot', target: 5, me: blank(), them: blank(), themName: 'Bot' };
  const themShort = () => (view.mode === 'online' ? view.themName : 'the Bot');

  function renderBoard() {
    const on = M.nukeOn(view.target);
    $('#target-label').textContent = view.target;
    el.scoreYou.textContent = view.me.score;
    el.scoreThem.textContent = view.them.score;
    el.nameYou.textContent = 'You';
    el.nameThem.textContent = view.mode === 'online' ? `👤 ${view.themName}` : '🤖 Bot';
    el.nameThem.title = el.nameThem.textContent;
    renderStreak(el.streakYou, view.me, on);
    renderStreak(el.streakThem, view.them, on);

    el.nuke.hidden = !on;
    const n = view.me.nukes;
    const left = M.STREAK_FOR_NUKE - view.me.streak;
    el.nuke.classList.toggle('ready', n > 0);
    el.nukeName.innerHTML = `${NUKE_ICO} Nuke${n > 1 ? ` ×${n}` : ''}`;
    el.nukeNote.textContent = n > 0
      ? `Ready! ${left} more win${left === 1 ? '' : 's'} in a row for another`
      : `Win ${left} more in a row to unlock`;
    updateControls();
  }

  function renderStreak(node, p, on) {
    node.hidden = !on;
    let html = '';
    for (let i = 0; i < M.STREAK_FOR_NUKE; i++) html += `<span class="dot${i < p.streak ? ' on' : ''}"></span>`;
    html += `<img class="nuke-icon" src="${NUKE.icon}" alt="">${p.nukes > 1 ? `<span class="nuke-count">×${p.nukes}</span>` : ''}`;
    node.innerHTML = html;
    node.classList.toggle('ready', p.nukes > 0);
  }

  /* ---------- One turn: Rock! Paper! Scissors! Shoot! ---------- */
  const turn = { open: false, myPick: null, timers: [] };
  const at = (time, fn) => turn.timers.push(setTimeout(fn, Math.max(0, time - Date.now())));
  function clearTurnTimers() { turn.timers.forEach(clearTimeout); turn.timers = []; }

  function updateControls() {
    const live = turn.open && !turn.myPick;
    el.choices.classList.toggle('live', live);
    el.choices.querySelectorAll('.choice').forEach((b) => { b.disabled = !live; });
    el.nuke.disabled = !live || view.me.nukes === 0;
  }

  function resetArena() {
    el.arena.classList.remove('clash');
    for (const b of [el.pickYou, el.pickThem]) { b.className = 'bubble'; setBubble(b, 'fist'); }
  }
  function showWord(text, dur, shoot) {
    el.word.textContent = text;
    el.word.className = `word${shoot ? ' shoot' : ''}`;
    el.word.style.setProperty('--dur', `${dur}ms`);
    void el.word.offsetWidth;
    el.word.classList.add('go');
  }
  function hideWord() { el.word.className = 'word'; }
  function startBar(ms) {
    el.bar.style.setProperty('--dur', `${Math.max(0, ms)}ms`);
    el.bar.classList.remove('on');
    void el.bar.offsetWidth;
    el.bar.classList.add('on');
  }
  function stopBar() { el.bar.classList.remove('on'); }
  function setResult(html, kind = '') {
    el.result.hidden = !html;
    el.result.innerHTML = html;
    el.result.className = `result ${kind}`;
  }
  function pumpFists() {
    restart(el.pickYou, 'pump');
    restart(el.pickThem, 'pump');
    restart(el.vs, 'pulse');
  }

  /** t: { startAt, shootAt, closeAt } in this browser's clock. */
  function beginTurn(t) {
    clearTurnTimers();
    turn.open = false;
    turn.myPick = null;
    resetArena();
    setResult('');
    stopBar();
    updateControls();
    ['Rock!', 'Paper!', 'Scissors!'].forEach((w, i) => at(t.startAt + i * WORD_MS, () => { showWord(w, WORD_MS); pumpFists(); }));
    at(t.shootAt, () => {
      showWord('Shoot!', Math.max(300, t.closeAt - Date.now()), true);
      pumpFists();
      turn.open = Date.now() < t.closeAt;
      startBar(t.closeAt - Date.now());
      updateControls();
    });
    at(t.closeAt, () => {
      turn.open = false;
      stopBar();
      updateControls();
      if (!turn.myPick) setBubble(el.pickYou, null);
    });
  }

  function cancelTurn(message) {
    clearTurnTimers();
    turn.open = false;
    stopBar();
    hideWord();
    resetArena();
    setResult(message);
    updateControls();
  }

  function choose(id) {
    if (!turn.open || turn.myPick || !ctl) return;
    if (!ctl.pick(id)) return;
    turn.myPick = id;
    setBubble(el.pickYou, id);
    el.pickYou.classList.add('locked');
    updateControls();
  }
  function themPicked() { el.pickThem.classList.add('ready'); }

  /** A result seen from this player's side. */
  function persp(r, seat) {
    return {
      mine: r.picks[seat],
      theirs: r.picks[1 - seat],
      out: seat === 0 ? r.outcome : -r.outcome,
      reason: r.reason,
      unlockedMe: r.unlocked[seat],
      unlockedThem: r.unlocked[1 - seat],
    };
  }

  function message(r) {
    const them = esc(themShort());
    const Them = cap(them);
    switch (r.reason) {
      case 'none': return "💤 Nobody picked in time. No point.";
      case 'timeout': return r.out === 1 ? `💤 ${Them} didn't pick in time. Your point!` : `⏰ Too slow! Point to ${them}.`;
      case 'same': return `Both picked ${label(r.mine)}. It's a tie!`;
      case 'double-nuke': return `${NUKE_ICO}${NUKE_ICO} Double Nuke! Total wipeout. Tie.`;
      case 'nuke': return r.out === 1
        ? `Your ${label('nuke')} obliterates ${label(r.theirs)}! You score! 🎉`
        : `${Them}'s ${label('nuke')} obliterates your ${label(r.mine)}. ${Them} scores.`;
      default: {
        const [w, l] = r.out === 1 ? [r.mine, r.theirs] : [r.theirs, r.mine];
        return `${R.describe(w, l, label(w), label(l))}! ${r.out === 1 ? 'You score! 🎉' : `${Them} scores.`}`;
      }
    }
  }

  function showResult(r, me, them) {
    clearTurnTimers();
    turn.open = false;
    stopBar();
    hideWord();
    updateControls();
    el.pickYou.className = 'bubble';
    el.pickThem.className = 'bubble';
    setBubble(el.pickYou, r.mine);
    setBubble(el.pickThem, r.theirs);
    if (r.mine === 'nuke' || r.theirs === 'nuke') nukeFx();
    restart(el.arena, 'clash');

    turn.timers.push(setTimeout(() => {
      if (r.out === 0) {
        el.pickYou.classList.add('tie');
        el.pickThem.classList.add('tie');
      } else {
        (r.out === 1 ? el.pickYou : el.pickThem).classList.add('win');
        (r.out === 1 ? el.pickThem : el.pickYou).classList.add('lose');
        restart(r.out === 1 ? el.scoreYou : el.scoreThem, 'bump');
      }
      setResult(message(r), r.out === 1 ? 'win' : r.out === -1 ? 'lose' : '');
      view.me = me;
      view.them = them;
      renderBoard();
      if (r.unlockedMe) toast(`${NUKE_ICO} ${me.nukes > 1 ? `ANOTHER NUKE! You have ${me.nukes}` : 'NUKE UNLOCKED!'} ${NUKE_ICO}`);
      else if (r.unlockedThem) toast(`⚠️ ${esc(cap(themShort()))} ${them.nukes > 1 ? `now has ${them.nukes} Nukes!` : 'earned a Nuke!'} ${NUKE_ICO}`);
    }, 260));
  }

  let toastTimer;
  function toast(text) {
    clearTimeout(toastTimer);
    el.toast.hidden = false;
    el.toast.innerHTML = text;
    restart(el.toast, 'show');
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2400);
  }

  function nukeFx() {
    restart(el.flash, 'go');
    restart(el.app, 'quake');
  }

  /* ---------- Popups ---------- */
  const isOpen = (id) => !$(id).hidden;
  function openModal(id) {
    const m = $(id);
    m.hidden = false;
    const first = m.querySelector('input:not([readonly]):not([hidden]), .btn:not([hidden])');
    if (first && !first.closest('[hidden]')) first.focus();
  }
  function closeModal(id) { $(id).hidden = true; }

  function openHow() {
    if (ctl && ctl.mode === 'bot' && !el.game.hidden) ctl.pause();
    openModal('#modal-how');
  }
  function closeHow() {
    closeModal('#modal-how');
    if (ctl && ctl.mode === 'bot' && !el.game.hidden && !document.hidden) ctl.resume();
  }
  $('#modal-how').addEventListener('click', (e) => {
    if (e.target.id === 'modal-how' || e.target.closest('[data-close]')) closeHow();
  });

  function showEnd({ won, title, score, again }) {
    $('#end-emoji').innerHTML = won ? '🏆' : '<img src="icons/burst.svg" alt="">';
    $('#end-title').textContent = title;
    $('#end-score').textContent = score;
    $('#end-note').textContent = '';
    const btn = $('#btn-again');
    btn.hidden = !again;
    btn.disabled = false;
    btn.textContent = again || '';
    openModal('#modal-end');
  }
  function showNotice(title) {
    $('#end-emoji').innerHTML = '👋';
    $('#end-title').textContent = title;
    $('#end-score').textContent = '';
    $('#end-note').textContent = '';
    $('#btn-again').hidden = true;
    openModal('#modal-end');
  }

  /* ---------- Playing the Bot ---------- */
  let ctl = null; // the current game: bot or online

  /** Guess the player's next object from what they've picked before (and after their last pick). */
  function predict(history) {
    const last = history[history.length - 1];
    const score = Object.fromEntries(ORDER.map((id) => [id, 0]));
    history.forEach((id, i) => {
      score[id] += 1;
      if (i > 0 && history[i - 1] === last) score[id] += 2;
    });
    const best = Math.max(...Object.values(score));
    return pickOne(ORDER.filter((id) => score[id] === best));
  }

  function decideBot(level, match, history) {
    const L = LEVELS[level] || LEVELS.medium;
    const bot = match.players[1];
    const you = match.players[0];
    const delay = rand(L.delay[0], L.delay[1]);
    if (Math.random() < L.miss) return { pick: null, delay };
    if (M.canPick(match, 1, 'nuke')) {
      const pressure = bot.score === match.target - 1 || you.score === match.target - 1;
      const blockStreak = level === 'hard' && you.streak === M.STREAK_FOR_NUKE - 1;
      const fire = level === 'easy' ? Math.random() < L.nuke : pressure || blockStreak || Math.random() < L.nuke;
      if (fire) return { pick: 'nuke', delay };
    }
    if (history.length >= 2 && Math.random() < L.counter) return { pick: pickOne(beatenBy(predict(history))), delay };
    return { pick: pickOne(ORDER), delay };
  }

  function BotController(target, level) {
    const match = M.newMatch(target);
    const history = [];
    let current = null;
    let n = 0;
    let timers = [];
    let paused = false;
    let stopped = false;
    const later = (ms, fn) => timers.push(setTimeout(fn, Math.max(0, ms)));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    function schedule(delay) {
      clear();
      if (paused || stopped || match.over) return;
      const startAt = Date.now() + delay;
      const shootAt = startAt + 3 * WORD_MS;
      const closeAt = shootAt + SHOOT_MS;
      current = { n: ++n, startAt, shootAt, closeAt, picks: [undefined, undefined] };
      beginTurn(current);
      const bot = decideBot(level, match, history);
      if (bot.pick) later(shootAt - Date.now() + bot.delay, () => setPick(1, bot.pick));
      later(closeAt - Date.now() + 30, resolve);
    }
    function setPick(i, pick) {
      const t = current;
      const now = Date.now();
      if (!t || t.picks[i] !== undefined || now < t.shootAt || now > t.closeAt) return false;
      if (!M.canPick(match, i, pick)) return false;
      t.picks[i] = pick;
      if (i === 1) themPicked();
      if (t.picks.every((p) => p !== undefined)) later(0, resolve);
      return true;
    }
    function resolve() {
      if (!current) return;
      clear();
      const t = current;
      current = null;
      const res = M.playTurn(match, t.picks.map((p) => (p === undefined ? null : p)));
      if (res.picks[0] && res.picks[0] !== 'nuke') history.push(res.picks[0]);
      showResult(persp(res, 0), { ...match.players[0] }, { ...match.players[1] });
      if (match.over) {
        later(1400, () => {
          const won = match.winner === 0;
          showEnd({
            won,
            title: won ? 'You beat the Bot!' : 'The Bot wins this one!',
            score: `You ${match.players[0].score} – ${match.players[1].score} Bot`,
            again: 'Play again',
          });
        });
      } else {
        later(RESULT_MS, () => schedule(0));
      }
    }

    return {
      mode: 'bot',
      start() { schedule(700); },
      pick: (p) => setPick(0, p),
      pause() {
        if (stopped || match.over || paused) return;
        paused = true;
        clear();
        if (current) { current = null; cancelTurn('⏸️ Paused'); }
      },
      resume() {
        if (!paused || stopped) return;
        paused = false;
        setResult('');
        schedule(500);
      },
      stop() { stopped = true; clear(); current = null; },
    };
  }

  function startBot() {
    closeModal('#modal-end');
    stopGame();
    view.mode = 'bot';
    view.target = settings.target;
    view.me = blank();
    view.them = blank();
    ctl = BotController(settings.target, settings.level);
    enterGame();
    ctl.start();
  }

  function enterGame() {
    showScreen('game');
    cancelTurn('');
    renderBoard();
    clearHint();
  }

  function stopGame() {
    if (ctl && ctl.stop) ctl.stop();
    ctl = null;
    cancelTurn('');
  }

  /* ---------- Playing a friend online ---------- */
  let socket = null;
  let socketReady = null;
  let lastState = null;
  const SESSION = 'urps-session';
  const getSession = () => { try { return JSON.parse(sessionStorage.getItem(SESSION)); } catch { return null; } };
  const saveSession = (s) => { try { sessionStorage.setItem(SESSION, JSON.stringify(s)); } catch { /* ignore */ } };
  const clearSession = () => { try { sessionStorage.removeItem(SESSION); } catch { /* ignore */ } };

  function getSocket() {
    if (socketReady) return socketReady;
    socketReady = new Promise((resolve, reject) => {
      if (location.protocol === 'file:') {
        reject(new Error('Playing a friend needs the game server. Run "npm start" and open http://localhost:3000.'));
        return;
      }
      const s = document.createElement('script');
      s.src = '/socket.io/socket.io.js';
      s.onload = () => {
        socket = window.io();
        socket.on('connect_error', (e) => {
          if (e && e.message === 'password required') {
            location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search);
          }
        });
        socket.on('connect', () => {
          const sess = getSession();
          if (sess && ctl && ctl.mode === 'online') {
            socket.emit('resume', sess, (res) => { if (!res || !res.ok) roomClosed('That game has ended.'); });
          }
        });
        socket.on('disconnect', () => { if (ctl && ctl.mode === 'online') toast('Connection lost. Reconnecting…'); });
        socket.on('state', (v) => {
          lastState = v;
          if (ctl && ctl.mode === 'online' && ctl.code === v.code) ctl.onState(v);
        });
        socket.on('closed', (m) => roomClosed((m && m.reason) || 'The game ended.'));
        resolve(socket);
      };
      s.onerror = () => {
        socketReady = null;
        reject(new Error("Couldn't reach the game server. Check your connection and try again."));
      };
      document.head.append(s);
    });
    return socketReady;
  }

  function ask(event, data) {
    return new Promise((resolve) => {
      socket.timeout(8000).emit(event, data, (err, res) => {
        resolve(err ? { ok: false, error: "The server didn't answer. Try again." } : res || { ok: false });
      });
    });
  }

  function OnlineController(code) {
    let lastTurn = 0;
    let lastResult = 0;
    let shownOver = false;
    let v = null;

    const c = {
      mode: 'online',
      code,
      onState(state) {
        v = state;
        const seat = v.you;
        const other = 1 - seat;
        const offset = v.serverNow - Date.now(); // server clock minus this browser's clock
        view.mode = 'online';
        view.target = v.target;
        view.themName = v.names[other] || 'Friend';

        if (v.phase === 'waiting') { showWaiting(code); return; }
        closeModal('#modal-friend');
        closeModal('#modal-join');
        if (el.game.hidden) { view.me = { ...v.players[seat] }; view.them = { ...v.players[other] }; enterGame(); }

        let animating = false;
        if (v.last && v.last.n !== lastResult) {
          lastResult = v.last.n;
          animating = true;
          showResult(persp(v.last, seat), { ...v.players[seat] }, { ...v.players[other] });
        }
        if (v.phase === 'turn' && v.turn.n !== lastTurn) {
          lastTurn = v.turn.n;
          if (shownOver) { shownOver = false; closeModal('#modal-end'); }
          view.me = { ...v.players[seat] };
          view.them = { ...v.players[other] };
          renderBoard();
          beginTurn({ startAt: v.turn.startAt - offset, shootAt: v.turn.shootAt - offset, closeAt: v.turn.closeAt - offset });
          animating = true;
        }
        if (v.phase === 'turn' && v.turn.picked[other]) themPicked();
        if (v.phase === 'paused') {
          cancelTurn(v.connected[other] ? '⏳ Reconnecting…' : `⏳ Waiting for ${esc(view.themName)} to come back…`);
        }
        if (v.phase === 'over') {
          if (!shownOver) {
            shownOver = true;
            const won = v.winner === seat;
            setTimeout(() => {
              if (!ctl || ctl !== c) return;
              showEnd({
                won,
                title: won ? 'You win the match!' : `${view.themName} wins this one!`,
                score: `You ${v.players[seat].score} – ${v.players[other].score} ${view.themName}`,
                again: 'Rematch',
              });
              c.showRematch();
            }, 1400);
          } else {
            c.showRematch();
          }
        }
        if (!animating && v.players) {
          view.me = { ...v.players[seat] };
          view.them = { ...v.players[other] };
          renderBoard();
        }
      },
      showRematch() {
        if (!v || isOpen('#modal-end') === false) return;
        const note = $('#end-note');
        const btn = $('#btn-again');
        if (v.rematch[v.you]) { btn.disabled = true; note.textContent = `Waiting for ${view.themName}…`; }
        else if (v.rematch[1 - v.you]) note.textContent = `${view.themName} wants a rematch!`;
      },
      pick(id) {
        if (!v || v.phase !== 'turn') return false;
        if (!M.canPick({ target: v.target, players: v.players }, v.you, id)) return false;
        socket.emit('pick', { n: v.turn.n, pick: id });
        return true;
      },
      rematch() { socket.emit('rematch'); },
      stop() {
        if (socket) socket.emit('leave');
        clearSession();
      },
    };
    if (lastState && lastState.code === code) setTimeout(() => { if (ctl === c) c.onState(lastState); }, 0);
    return c;
  }

  function startOnline(res) {
    saveSession({ code: res.code, token: res.token });
    if (ctl && ctl.mode === 'bot') ctl.stop();
    cancelTurn('');
    ctl = OnlineController(res.code);
  }

  function roomClosed(reason) {
    if (!ctl || ctl.mode !== 'online') return;
    ctl = null;
    clearSession();
    cancelTurn('');
    ['#modal-friend', '#modal-join', '#modal-how'].forEach(closeModal);
    showScreen('start');
    showNotice(reason);
  }

  function leaveOnline() {
    stopGame();
    showScreen('start');
  }

  // Play a Friend: make a link
  const friendErr = $('#friend-error');
  function openFriend() {
    $('#friend-create').hidden = false;
    $('#friend-wait').hidden = true;
    $('#friend-name').value = settings.name;
    $('#btn-create').disabled = false;
    friendErr.textContent = '';
    showTarget();
    openModal('#modal-friend');
  }
  function showWaiting(code) {
    $('#friend-create').hidden = true;
    $('#friend-wait').hidden = false;
    $('#friend-link').value = `${location.origin}/?join=${code}`;
    friendErr.textContent = '';
    if (!isOpen('#modal-friend')) openModal('#modal-friend');
  }
  const saveName = (input) => {
    settings.name = input.value.trim().slice(0, 16);
    store.set('name', settings.name);
    return settings.name || 'Player';
  };
  $('#btn-create').addEventListener('click', async () => {
    const btn = $('#btn-create');
    btn.disabled = true;
    friendErr.textContent = '';
    try {
      await getSocket();
      const res = await ask('create', { name: saveName($('#friend-name')), target: settings.target });
      if (!res.ok) throw new Error(res.error || 'Could not create the game.');
      startOnline(res);
      showWaiting(res.code);
    } catch (e) {
      friendErr.textContent = e.message;
      btn.disabled = false;
    }
  });
  $('#friend-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-create').click(); });
  const shareable = typeof navigator.share === 'function' && matchMedia('(hover: none)').matches;
  $('#btn-copy').textContent = shareable ? 'Share' : 'Copy';
  $('#btn-copy').addEventListener('click', async () => {
    const link = $('#friend-link').value;
    try {
      if (shareable) await navigator.share({ title: 'Ultra RPS', text: 'Play Ultra RPS with me!', url: link });
      else { await navigator.clipboard.writeText(link); $('#btn-copy').textContent = 'Copied!'; }
    } catch {
      $('#friend-link').select();
    }
  });
  function cancelFriend() {
    if (ctl && ctl.mode === 'online') stopGame();
    closeModal('#modal-friend');
  }
  $('#btn-cancel-friend').addEventListener('click', cancelFriend);
  $('#friend-x').addEventListener('click', cancelFriend);

  // Joining from a link
  const joinErr = $('#join-error');
  let joinCode = null;
  async function openJoin(code) {
    joinCode = code;
    $('#join-title').textContent = '👥 Join game';
    $('#join-sub').textContent = 'Checking the link…';
    $('#join-form').hidden = true;
    joinErr.textContent = '';
    openModal('#modal-join');
    try {
      await getSocket();
      const res = await ask('peek', { code });
      if (!res.ok) throw new Error(res.error);
      $('#join-title').textContent = `👥 Join ${res.host}'s game`;
      $('#join-sub').textContent = `${res.host} invited you! First to ${res.target}.`;
      $('#join-form').hidden = false;
      $('#join-name').value = settings.name;
      $('#join-name').focus();
    } catch (e) {
      $('#join-sub').textContent = '';
      joinErr.textContent = e.message || 'That game link has expired or is wrong.';
    }
  }
  $('#btn-join').addEventListener('click', async () => {
    const btn = $('#btn-join');
    btn.disabled = true;
    joinErr.textContent = '';
    const res = await ask('join', { code: joinCode, name: saveName($('#join-name')) });
    btn.disabled = false;
    if (!res.ok) { joinErr.textContent = res.error || 'Could not join.'; return; }
    history.replaceState(null, '', location.pathname);
    startOnline(res);
  });
  $('#join-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-join').click(); });
  $('#btn-join-home').addEventListener('click', () => {
    history.replaceState(null, '', location.pathname);
    closeModal('#modal-join');
  });

  /* ---------- Buttons ---------- */
  $('#btn-how').addEventListener('click', openHow);
  $('#btn-help').addEventListener('click', openHow);
  $('#btn-play').addEventListener('click', startBot);
  $('#btn-friend').addEventListener('click', openFriend);
  $('#btn-home').addEventListener('click', () => {
    if (ctl && ctl.mode === 'online' && !confirm(`Leave this game? ${view.themName} will be told you left.`)) return;
    stopGame();
    showScreen('start');
  });
  $('#btn-again').addEventListener('click', () => {
    if (ctl && ctl.mode === 'online') {
      ctl.rematch();
      $('#btn-again').disabled = true;
      $('#end-note').textContent = `Waiting for ${view.themName}…`;
    } else {
      startBot();
    }
  });
  $('#btn-end-home').addEventListener('click', () => {
    closeModal('#modal-end');
    if (ctl && ctl.mode === 'online') leaveOnline();
    else { stopGame(); showScreen('start'); }
  });

  /* ---------- Keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen('#modal-how')) { closeHow(); return; }
    if (el.game.hidden || document.querySelector('.backdrop:not([hidden])')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= ORDER.length) choose(ORDER[n - 1]);
    else if (e.key === 'n' || e.key === 'N') choose('nuke');
  });

  // Don't hand the Bot free points while you're in another tab.
  document.addEventListener('visibilitychange', () => {
    if (!ctl || ctl.mode !== 'bot' || el.game.hidden) return;
    if (document.hidden) ctl.pause();
    else if (!isOpen('#modal-how') && !isOpen('#modal-end')) ctl.resume();
  });

  /* ---------- On load: a join link, or back into a game after a reload ---------- */
  const joinParam = new URLSearchParams(location.search).get('join');
  if (joinParam) {
    openJoin(joinParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8));
  } else if (getSession()) {
    const sess = getSession();
    getSocket()
      .then(() => ask('resume', sess))
      .then((res) => { if (res.ok) startOnline(res); else clearSession(); })
      .catch(clearSession);
  }
})();
