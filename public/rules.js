/* Ultra RPS rules: the single source of truth for who beats who, and why.
   Each object beats 3 and loses to 3. Rock/Paper/Scissors keep their classic triangle. */
(function (root) {
  // how: what happens when this object beats each one in `beats`. {W} = winner, {L} = loser.
  const THROWS = {
    rock: {
      name: 'Rock', emoji: '🪨', color: '#ff8a00',
      beats: ['scissors', 'knife', 'bulletTrain'],
      how: { scissors: '{W} smashes {L}', knife: '{W} blunts {L}', bulletTrain: '{W} on the track derails {L}' },
    },
    paper: {
      name: 'Paper', emoji: '📄', color: '#2f6bff',
      beats: ['rock', 'bouncyCastle', 'bulletTrain'],
      how: { rock: '{W} covers {L}', bouncyCastle: "{W} clogs {L}'s air blower", bulletTrain: "{W} covers {L}'s windscreen" },
    },
    scissors: {
      name: 'Scissors', emoji: '✂️', color: '#ffd000',
      beats: ['paper', 'bouncyCastle', 'knife'],
      how: { paper: '{W} cut {L}', bouncyCastle: '{W} pop {L}', knife: "{W} grab {L}'s blade and twist it away" },
    },
    bouncyCastle: {
      name: 'Bouncy Castle', emoji: '🏰', color: '#8f3fff',
      beats: ['rock', 'dinosaur', 'bulletTrain'],
      how: { rock: '{L} bounces right off {W}', dinosaur: "{W} traps {L} (tiny arms, can't climb out)", bulletTrain: '{W} cushions {L} to a stop' },
    },
    knife: {
      name: 'Knife', emoji: '🔪', color: '#ff2e63',
      beats: ['paper', 'bouncyCastle', 'dinosaur'],
      how: { paper: '{W} slices {L}', bouncyCastle: '{W} pops {L}', dinosaur: "{W} stabs {L}'s foot" },
    },
    dinosaur: {
      name: 'Dinosaur', emoji: '🦖', color: '#ff4fb8',
      beats: ['paper', 'scissors', 'rock'],
      how: { paper: '{W} shreds {L}', scissors: '{W} stomps {L}', rock: '{W} swallows {L} whole' },
    },
    bulletTrain: {
      name: 'Bullet Train', emoji: '🚄', color: '#13c26b',
      beats: ['dinosaur', 'knife', 'scissors'],
      how: { dinosaur: '{W} flattens {L}', knife: '{W} runs over {L}', scissors: '{W} runs over {L}' },
    },
  };

  const ORDER = Object.keys(THROWS);
  ORDER.forEach((id) => { THROWS[id].icon = `icons/${id}.svg`; });

  const NUKE = { name: 'Nuke Bomb', emoji: '☢️', icon: 'icons/nuke.svg' };

  /** Throws that beat `id`. */
  function beatenBy(id) {
    return ORDER.filter((other) => THROWS[other].beats.includes(id));
  }

  /** 1 if a beats b, -1 if b beats a, 0 for a tie. 'nuke' beats every normal throw. */
  function outcome(a, b) {
    if (a === b) return 0;
    if (a === 'nuke') return 1;
    if (b === 'nuke') return -1;
    if (THROWS[a].beats.includes(b)) return 1;
    if (THROWS[b].beats.includes(a)) return -1;
    throw new Error(`No rule for ${a} vs ${b}`);
  }

  /** "Rock smashes Scissors": fill a winner's line with text (or HTML) for both sides. */
  function describe(winner, loser, W, L) {
    return THROWS[winner].how[loser].replace('{W}', W).replace('{L}', L);
  }

  const api = { THROWS, ORDER, NUKE, beatenBy, outcome, describe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UltraRPS = api;
})(typeof window !== 'undefined' ? window : globalThis);
