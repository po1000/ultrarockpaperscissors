// Checks the match rules in public/match.js: run with `node scripts/check-match.js`.
const assert = require('assert');
const M = require('../public/match.js');

const results = [];
function check(name, fn) {
  try { fn(); results.push(`ok   ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); process.exitCode = 1; }
}

check('normal win scores and builds a streak', () => {
  const m = M.newMatch(5);
  const r = M.playTurn(m, ['paper', 'rock']);
  assert.equal(r.outcome, 1); assert.equal(r.reason, 'normal');
  assert.deepEqual(m.players[0], { score: 1, streak: 1, nukes: 0 });
});

check('3 wins in a row earn a Nuke, 6 earn two (they stack)', () => {
  const m = M.newMatch(10);
  for (let i = 0; i < 3; i++) M.playTurn(m, ['paper', 'rock']);
  assert.equal(m.players[0].nukes, 1);
  for (let i = 0; i < 3; i++) M.playTurn(m, ['paper', 'rock']);
  assert.equal(m.players[0].nukes, 2);
  assert.equal(m.players[0].streak, 0);
});

check('a Nuke beats everything, is spent, and its win does not count toward the next', () => {
  const m = M.newMatch(10);
  for (let i = 0; i < 3; i++) M.playTurn(m, ['paper', 'rock']);
  const r = M.playTurn(m, ['nuke', 'scissors']);
  assert.equal(r.outcome, 1); assert.equal(r.reason, 'nuke');
  assert.equal(m.players[0].nukes, 0); assert.equal(m.players[0].streak, 0); assert.equal(m.players[0].score, 4);
});

check('Nuke vs Nuke is a tie and spends both', () => {
  const m = M.newMatch(10);
  m.players[0].nukes = 1; m.players[1].nukes = 2;
  const r = M.playTurn(m, ['nuke', 'nuke']);
  assert.equal(r.outcome, 0); assert.equal(r.reason, 'double-nuke');
  assert.equal(m.players[0].nukes, 0); assert.equal(m.players[1].nukes, 1);
});

check('a Nuke you do not have is treated as no pick', () => {
  const m = M.newMatch(10);
  const r = M.playTurn(m, ['nuke', 'rock']);
  assert.equal(r.outcome, -1); assert.equal(r.reason, 'timeout');
});

check('not picking gives the other player the point (and it counts toward their streak)', () => {
  const m = M.newMatch(5);
  const r = M.playTurn(m, [null, 'rock']);
  assert.equal(r.outcome, -1); assert.equal(r.reason, 'timeout');
  assert.deepEqual(m.players[1], { score: 1, streak: 1, nukes: 0 });
});

check('nobody picking is no point and resets streaks', () => {
  const m = M.newMatch(5);
  M.playTurn(m, ['paper', 'rock']);
  const r = M.playTurn(m, [null, null]);
  assert.equal(r.outcome, 0); assert.equal(r.reason, 'none');
  assert.equal(m.players[0].score, 1); assert.equal(m.players[0].streak, 0);
});

check('ties reset both streaks', () => {
  const m = M.newMatch(5);
  M.playTurn(m, ['paper', 'rock']);
  M.playTurn(m, ['rock', 'rock']);
  assert.equal(m.players[0].streak, 0);
});

check('first to 3 has no Nuke', () => {
  const m = M.newMatch(3);
  M.playTurn(m, ['paper', 'rock']); M.playTurn(m, ['paper', 'rock']);
  const r = M.playTurn(m, ['paper', 'rock']);
  assert.deepEqual(r.unlocked, [false, false]);
  assert.equal(m.players[0].nukes, 0);
  assert.equal(m.over, true); assert.equal(m.winner, 0);
});

check('match ends at the target', () => {
  const m = M.newMatch(4);
  for (let i = 0; i < 4; i++) M.playTurn(m, ['rock', 'paper']);
  assert.equal(m.over, true); assert.equal(m.winner, 1);
});

check('targets are kept between 3 and 21', () => {
  assert.equal(M.clampTarget(1), 3); assert.equal(M.clampTarget(99), 21); assert.equal(M.clampTarget('7'), 7);
});

console.log(results.join('\n'));
