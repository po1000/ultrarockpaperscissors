(() => {
  const { THROWS, ORDER, NUKE, beatenBy, outcome } = window.UltraRPS;

  const STREAK_FOR_NUKE = 3;
  const CPU_NUKE_CHANCE = 0.45;

  const $ = (sel) => document.querySelector(sel);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const info = (id) => (id === 'nuke' ? NUKE : THROWS[id]);
  const label = (id) => `${info(id).emoji} ${info(id).name}`;
  const emojis = (ids) => ids.map((id) => THROWS[id].emoji).join(' ');
  const names = (ids) => ids.map((id) => THROWS[id].name).join(', ');

  const newPlayer = () => ({ score: 0, streak: 0, nukes: 0 }); // nukes: saved-up count, reset each match
  const state = { target: 5, busy: false, over: false, you: newPlayer(), cpu: newPlayer() };
  const nukeOn = () => state.target > STREAK_FOR_NUKE; // first-to-3 would end before a nuke could matter

  const el = {
    start: $('#screen-start'),
    game: $('#screen-game'),
    choices: $('#choices'),
    nuke: $('#btn-nuke'),
    nukeNote: $('#nuke-note'),
    nukeName: $('#nuke-name'),
    result: $('#result'),
    hint: $('#hint'),
    pickYou: $('#pick-you'),
    pickCpu: $('#pick-cpu'),
    scoreYou: $('#score-you'),
    scoreCpu: $('#score-cpu'),
    streakYou: $('#streak-you'),
    streakCpu: $('#streak-cpu'),
    toast: $('#toast'),
    flash: $('#flash'),
    app: $('#app'),
  };
  const defaultHint = el.hint.textContent;

  /* ---------- Build the throw buttons ---------- */
  ORDER.forEach((id, i) => {
    const t = THROWS[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice';
    b.dataset.id = id;
    b.style.setProperty('--tint', t.tint);
    b.title = `Key ${i + 1}`;
    b.setAttribute('aria-label', `${t.name}. Beats ${names(t.beats)}. Loses to ${names(beatenBy(id))}.`);
    b.innerHTML = `<span class="e" aria-hidden="true">${t.emoji}</span><span class="n">${t.name}</span>`;
    b.addEventListener('click', () => play(id));
    b.addEventListener('mouseenter', () => showHint(id));
    b.addEventListener('focus', () => showHint(id));
    b.addEventListener('mouseleave', clearHint);
    b.addEventListener('blur', clearHint);
    el.choices.append(b);
  });
  el.nuke.addEventListener('click', () => play('nuke'));
  el.nuke.addEventListener('mouseenter', () => showHint('nuke'));
  el.nuke.addEventListener('mouseleave', clearHint);

  function showHint(id) {
    if (id === 'nuke') {
      el.hint.textContent = '☢️ Nuke beats everything. Every 3 wins in a row earns another.';
      return;
    }
    const t = THROWS[id];
    el.hint.textContent = `${t.emoji} beats ${emojis(t.beats)}  ·  loses to ${emojis(beatenBy(id))}`;
  }
  function clearHint() { el.hint.textContent = defaultHint; }

  /* ---------- Build the "Who beats who" list ---------- */
  const mu = $('#matchups');
  ORDER.forEach((id) => {
    const t = THROWS[id];
    const row = document.createElement('div');
    row.className = 'mu';
    row.style.setProperty('--tint', t.tint);
    row.innerHTML = `
      <span class="self">${t.emoji} ${t.name}</span>
      <span class="col"><span class="tag">Beats</span><span class="ems" title="${names(t.beats)}">${emojis(t.beats)}</span></span>
      <span class="col"><span class="tag">Loses to</span><span class="ems" title="${names(beatenBy(id))}">${emojis(beatenBy(id))}</span></span>`;
    mu.append(row);
  });
  const special = document.createElement('div');
  special.className = 'mu special';
  special.innerHTML = `
    <span class="self">☢️ Nuke Bomb</span>
    <span class="col"><span class="tag">Beats</span>Everything! Earn one for every 3 wins in a row and save them up.</span>`;
  mu.append(special);

  /* ---------- Screens ---------- */
  function showScreen(name) {
    el.start.hidden = name !== 'start';
    el.game.hidden = name !== 'game';
    el.app.classList.toggle('in-game', name === 'game');
  }

  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      state.target = Number(chip.dataset.target);
      $('#target-note').hidden = nukeOn();
    });
  });

  function startMatch() {
    state.you = newPlayer();
    state.cpu = newPlayer();
    state.busy = false;
    state.over = false;
    $('#target-label').textContent = state.target;
    resetBubble(el.pickYou, '❔');
    resetBubble(el.pickCpu, '❔');
    setResult('Pick your throw!');
    render();
    showScreen('game');
  }

  /* ---------- Rendering ---------- */
  function render() {
    el.scoreYou.textContent = state.you.score;
    el.scoreCpu.textContent = state.cpu.score;
    renderStreak(el.streakYou, state.you);
    renderStreak(el.streakCpu, state.cpu);

    const n = state.you.nukes;
    const left = STREAK_FOR_NUKE - state.you.streak;
    el.nuke.classList.toggle('ready', n > 0);
    el.nuke.classList.toggle('off', !nukeOn());
    el.nuke.disabled = n === 0 || state.busy || state.over;
    el.nukeName.textContent = n > 1 ? `☢️ Nuke ×${n}` : '☢️ Nuke';
    if (!nukeOn()) el.nukeNote.textContent = 'Off in first-to-3 games';
    else if (n > 0) el.nukeNote.textContent = `Ready! Next one in ${left} more win${left === 1 ? '' : 's'} in a row`;
    else el.nukeNote.textContent = `Win ${left} more in a row to unlock`;

    el.choices.querySelectorAll('.choice').forEach((b) => { b.disabled = state.busy || state.over; });
  }

  function renderStreak(node, p) {
    const filled = p.streak;
    let html = '';
    for (let i = 0; i < STREAK_FOR_NUKE; i++) html += `<span class="dot${i < filled ? ' on' : ''}"></span>`;
    html += `<span class="nuke-icon">☢️</span>${p.nukes > 1 ? `<span class="nuke-count">×${p.nukes}</span>` : ''}`;
    node.innerHTML = html;
    node.className = `streak ${p.nukes > 0 ? 'ready' : ''} ${nukeOn() ? '' : 'off'}`;
  }

  function resetBubble(node, text) {
    node.className = 'bubble';
    node.textContent = text;
  }

  function setResult(text, kind = '') {
    el.result.textContent = text;
    el.result.className = `result ${kind}`;
  }

  function bump(node) {
    node.classList.remove('bump');
    void node.offsetWidth; // restart animation
    node.classList.add('bump');
  }

  let toastTimer;
  function toast(text) {
    clearTimeout(toastTimer);
    el.toast.hidden = false;
    el.toast.textContent = text;
    el.toast.style.animation = 'none';
    void el.toast.offsetWidth;
    el.toast.style.animation = '';
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
  }

  function nukeFx() {
    for (const node of [el.flash, el.app]) {
      const cls = node === el.flash ? 'go' : 'quake';
      node.classList.remove(cls);
      void node.offsetWidth;
      node.classList.add(cls);
    }
  }

  /* ---------- Game logic ---------- */
  function cpuChoose() {
    const { cpu, you, target } = state;
    if (cpu.nukes > 0) {
      const pressure = cpu.score === target - 1 || you.score === target - 1;
      if (pressure || Math.random() < CPU_NUKE_CHANCE) return 'nuke';
    }
    return ORDER[Math.floor(Math.random() * ORDER.length)];
  }

  /** Scores a won throw and returns true if this win unlocked a nuke. */
  function scoreWin(winner, loser, pick) {
    winner.score += 1;
    loser.streak = 0;
    if (pick === 'nuke') {
      winner.streak = 0;
      return false;
    }
    if (!nukeOn()) return false;
    winner.streak += 1;
    if (winner.streak >= STREAK_FOR_NUKE) {
      winner.nukes += 1;
      winner.streak = 0;
      return true;
    }
    return false;
  }

  async function play(youPick) {
    if (state.busy || state.over) return;
    if (youPick === 'nuke' && state.you.nukes === 0) return;

    state.busy = true;
    render();
    clearHint();
    const cpuPick = cpuChoose();

    // Little "Rock… Paper… Ultra!" countdown
    resetBubble(el.pickYou, '✊');
    resetBubble(el.pickCpu, '✊');
    el.pickYou.classList.add('shake');
    el.pickCpu.classList.add('shake');
    for (const word of ['Rock…', 'Paper…', 'ULTRA!']) {
      setResult(word);
      await wait(280);
    }

    resetBubble(el.pickYou, info(youPick).emoji);
    resetBubble(el.pickCpu, info(cpuPick).emoji);

    // Using a nuke spends it: a new one needs 3 fresh wins in a row.
    if (youPick === 'nuke') { state.you.nukes -= 1; state.you.streak = 0; }
    if (cpuPick === 'nuke') { state.cpu.nukes -= 1; state.cpu.streak = 0; }
    if (youPick === 'nuke' || cpuPick === 'nuke') nukeFx();

    const r = outcome(youPick, cpuPick);
    let unlocked = null;

    if (r === 0) {
      state.you.streak = 0;
      state.cpu.streak = 0;
      el.pickYou.classList.add('tie', 'pop');
      el.pickCpu.classList.add('tie', 'pop');
      setResult(youPick === 'nuke'
        ? '☢️☢️ Double Nuke! Total wipeout. It\'s a tie.'
        : `Both threw ${label(youPick)}. It's a tie!`);
    } else if (r === 1) {
      if (scoreWin(state.you, state.cpu, youPick)) unlocked = 'you';
      el.pickYou.classList.add('win');
      el.pickCpu.classList.add('lose');
      bump(el.scoreYou);
      setResult(`${winLine(youPick, cpuPick)} You score! 🎉`, 'win');
    } else {
      if (scoreWin(state.cpu, state.you, cpuPick)) unlocked = 'cpu';
      el.pickCpu.classList.add('win');
      el.pickYou.classList.add('lose');
      bump(el.scoreCpu);
      setResult(`${winLine(cpuPick, youPick)} CPU scores.`, 'lose');
    }

    if (state.you.score >= state.target || state.cpu.score >= state.target) state.over = true;
    state.busy = false;
    render();

    if (unlocked === 'you') toast(state.you.nukes > 1 ? `☢️ ANOTHER NUKE! You have ${state.you.nukes} ☢️` : '☢️ NUKE UNLOCKED! ☢️');
    if (unlocked === 'cpu') toast(state.cpu.nukes > 1 ? `⚠️ The CPU now has ${state.cpu.nukes} Nukes!` : '⚠️ The CPU unlocked a Nuke!');

    if (state.over) {
      await wait(1100);
      showEnd();
    }
  }

  function winLine(winPick, losePick) {
    if (winPick === 'nuke') return `☢️ NUKE! It obliterates ${label(losePick)}!`;
    return `${label(winPick)} ${THROWS[winPick].verb} ${label(losePick)}!`;
  }

  /* ---------- Popups ---------- */
  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    const m = $(id);
    m.hidden = false;
    const first = m.querySelector('.btn, .modal-x');
    if (first) first.focus();
  }
  function closeModal(m) {
    m.hidden = true;
    if (lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  }
  document.querySelectorAll('.backdrop').forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m && m.id !== 'modal-end') closeModal(m);
      if (e.target.closest('[data-close]')) closeModal(m);
    });
  });

  function showEnd() {
    const youWon = state.you.score > state.cpu.score;
    $('#end-emoji').textContent = youWon ? '🏆' : '💥';
    $('#end-title').textContent = youWon ? 'You win the match!' : 'The CPU wins this one!';
    $('#end-score').textContent = `${state.you.score} – ${state.cpu.score}`;
    openModal('#modal-end');
  }

  $('#btn-how').addEventListener('click', () => openModal('#modal-how'));
  $('#btn-help').addEventListener('click', () => openModal('#modal-how'));
  $('#btn-play').addEventListener('click', startMatch);
  $('#btn-home').addEventListener('click', () => showScreen('start'));
  $('#btn-again').addEventListener('click', () => { $('#modal-end').hidden = true; startMatch(); });
  $('#btn-end-home').addEventListener('click', () => { $('#modal-end').hidden = true; showScreen('start'); });

  /* ---------- Keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    const how = $('#modal-how');
    if (e.key === 'Escape' && !how.hidden) { closeModal(how); return; }
    if (el.game.hidden || !how.hidden || !$('#modal-end').hidden) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= ORDER.length) play(ORDER[n - 1]);
    else if (e.key === 'n' || e.key === 'N') play('nuke');
  });
})();
