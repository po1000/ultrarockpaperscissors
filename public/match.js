/* Ultra RPS match rules: scoring, streaks, Nukes and timing. Shared by the browser and the server. */
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('./rules.js') : root.UltraRPS;

  const TIMING = {
    WORD_MS: 650,    // "Rock!", "Paper!", "Scissors!" each show this long
    SHOOT_MS: 2000,  // the "Shoot!" window: the only time you can pick
    RESULT_MS: 2800, // pause on the result before the next turn
  };
  const STREAK_FOR_NUKE = 3;
  const MIN_TARGET = 3;
  const MAX_TARGET = 21;

  /** First-to-3 games end before a Nuke could matter, so they have none. */
  const nukeOn = (target) => target > STREAK_FOR_NUKE;
  const clampTarget = (n) => Math.min(MAX_TARGET, Math.max(MIN_TARGET, Math.round(Number(n)) || 5));

  const newPlayer = () => ({ score: 0, streak: 0, nukes: 0 });
  const newMatch = (target) => ({ target: clampTarget(target), over: false, winner: null, players: [newPlayer(), newPlayer()] });

  /** Is `pick` allowed for player i right now? */
  function canPick(match, i, pick) {
    if (pick === 'nuke') return nukeOn(match.target) && match.players[i].nukes > 0;
    return R.ORDER.includes(pick);
  }

  /**
   * Plays one turn. picks = [pickA, pickB]; each is a throw id, 'nuke', or null for "didn't pick in time".
   * Returns { picks, outcome: 1 (A wins) | -1 (B wins) | 0 (tie), reason, unlocked: [bool, bool] }.
   * reason: normal | nuke | same | double-nuke | timeout | none
   */
  function playTurn(match, picks) {
    const P = match.players;
    const [a, b] = picks.map((p, i) => (p && canPick(match, i, p) ? p : null));

    // A used Nuke is spent, and the streak toward the next one starts again.
    [a, b].forEach((p, i) => { if (p === 'nuke') { P[i].nukes -= 1; P[i].streak = 0; } });

    let outcome;
    let reason;
    if (a === null && b === null) { outcome = 0; reason = 'none'; }
    else if (a === null) { outcome = -1; reason = 'timeout'; }
    else if (b === null) { outcome = 1; reason = 'timeout'; }
    else {
      outcome = R.outcome(a, b);
      if (a === b) reason = a === 'nuke' ? 'double-nuke' : 'same';
      else reason = a === 'nuke' || b === 'nuke' ? 'nuke' : 'normal';
    }

    const unlocked = [false, false];
    if (outcome === 0) {
      P[0].streak = 0;
      P[1].streak = 0;
    } else {
      const w = outcome === 1 ? 0 : 1;
      const winPick = w === 0 ? a : b;
      P[w].score += 1;
      P[1 - w].streak = 0;
      // A win with a Nuke doesn't count toward the next one.
      if (winPick !== 'nuke' && nukeOn(match.target)) {
        P[w].streak += 1;
        if (P[w].streak >= STREAK_FOR_NUKE) {
          P[w].nukes += 1;
          P[w].streak = 0;
          unlocked[w] = true;
        }
      }
    }

    if (P[0].score >= match.target || P[1].score >= match.target) {
      match.over = true;
      match.winner = P[0].score >= match.target ? 0 : 1;
    }
    return { picks: [a, b], outcome, reason, unlocked };
  }

  const api = { TIMING, STREAK_FOR_NUKE, MIN_TARGET, MAX_TARGET, nukeOn, clampTarget, newMatch, canPick, playTurn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UltraMatch = api;
})(typeof window !== 'undefined' ? window : globalThis);
