/* Ultra RPS rules: the single source of truth for who beats who. */
(function (root) {
  const THROWS = {
    rock:         { name: 'Rock',          emoji: '🪨', verb: 'destroys', tint: '#e9d3bd', beats: ['scissors', 'knife', 'bulletTrain'] },
    paper:        { name: 'Paper',         emoji: '📄', verb: 'covers',   tint: '#bde3ff', beats: ['rock', 'bouncyCastle', 'bulletTrain'] },
    scissors:     { name: 'Scissors',      emoji: '✂️', verb: 'destroys', tint: '#ffbdd3', beats: ['paper', 'bouncyCastle', 'dinosaur'] },
    bouncyCastle: { name: 'Bouncy Castle', emoji: '🏰', verb: 'destroys', tint: '#ffe27a', beats: ['rock', 'dinosaur', 'bulletTrain'] },
    knife:        { name: 'Knife',         emoji: '🔪', verb: 'destroys', tint: '#cdd5ee', beats: ['paper', 'scissors', 'bouncyCastle'] },
    dinosaur:     { name: 'Dinosaur',      emoji: '🦖', verb: 'destroys', tint: '#b5f0c6', beats: ['rock', 'knife', 'paper'] },
    bulletTrain:  { name: 'Bullet Train',  emoji: '🚄', verb: 'destroys', tint: '#d5c3ff', beats: ['scissors', 'knife', 'dinosaur'] },
  };

  const ORDER = Object.keys(THROWS);

  const NUKE = { name: 'Nuke Bomb', emoji: '☢️', verb: 'obliterates' };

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

  const api = { THROWS, ORDER, NUKE, beatenBy, outcome };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UltraRPS = api;
})(typeof window !== 'undefined' ? window : globalThis);
