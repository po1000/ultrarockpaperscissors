// Checks rules.js against the rule sheet: run with `node scripts/check-rules.js`.
const { THROWS, ORDER, beatenBy, outcome } = require('../public/rules.js');

// "Beaten by" lists for the agreed rule sheet (each object beats 3, loses to 3).
const SHEET_BEATEN_BY = {
  rock: ['paper', 'bouncyCastle', 'bulletTrain'],
  paper: ['scissors', 'knife', 'dinosaur'],
  scissors: ['rock', 'knife', 'dinosaur'],
  bouncyCastle: ['paper', 'scissors', 'knife'],
  knife: ['rock', 'dinosaur', 'bulletTrain'],
  dinosaur: ['rock', 'bouncyCastle', 'bulletTrain'],
  bulletTrain: ['paper', 'scissors', 'bouncyCastle'],
};

const problems = [];
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

for (const id of ORDER) {
  if (!same(beatenBy(id), SHEET_BEATEN_BY[id])) {
    problems.push(`${id}: "Beaten by" on the sheet is ${SHEET_BEATEN_BY[id]}, but the "Destroys" lists say ${beatenBy(id)}`);
  }
  if (THROWS[id].beats.length !== 3) problems.push(`${id} beats ${THROWS[id].beats.length}, expected 3`);
  for (const b of THROWS[id].beats) {
    const how = THROWS[id].how[b];
    if (!how || !how.includes('{W}') || !how.includes('{L}')) problems.push(`${id} vs ${b}: missing or broken explanation`);
  }
}

let pairs = 0;
for (const a of ORDER) {
  for (const b of ORDER) {
    if (a >= b) continue;
    pairs++;
    const aWins = THROWS[a].beats.includes(b);
    const bWins = THROWS[b].beats.includes(a);
    if (aWins === bWins) problems.push(`${a} vs ${b}: ${aWins ? 'both win' : 'no winner'}`);
    if (outcome(a, b) !== -outcome(b, a)) problems.push(`${a} vs ${b}: outcome not symmetric`);
  }
  if (outcome('nuke', a) !== 1) problems.push(`nuke does not beat ${a}`);
}

if (problems.length) {
  console.error('Rule problems:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`OK: ${pairs} pairs checked, every throw beats 3 and loses to 3, nuke beats all.`);
