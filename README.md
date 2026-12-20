# Ultra RPS: By Paz&Genie

Rock Paper Scissors with 7 throws and a Nuke. Open `index.html` in a browser to play: no install or build step.

## Rules

Every throw beats 3 and loses to 3:

| Throw | Beats | Loses to |
|---|---|---|
| 🪨 Rock | Scissors, Knife, Bullet Train | Paper, Bouncy Castle, Dinosaur |
| 📄 Paper | Rock, Bouncy Castle, Bullet Train | Scissors, Knife, Dinosaur |
| ✂️ Scissors | Paper, Bouncy Castle, Dinosaur | Rock, Knife, Bullet Train |
| 🏰 Bouncy Castle | Rock, Dinosaur, Bullet Train | Paper, Scissors, Knife |
| 🔪 Knife | Paper, Scissors, Bouncy Castle | Rock, Dinosaur, Bullet Train |
| 🦖 Dinosaur | Rock, Knife, Paper | Scissors, Bullet Train, Bouncy Castle |
| 🚄 Bullet Train | Scissors, Knife, Dinosaur | Rock, Paper, Bouncy Castle |

**☢️ Nuke:** unlocked by winning 3 throws in a row (a tie or loss resets the streak). It beats everything and always scores. Each player, CPU included, can use one Nuke per match. Nuke vs Nuke is a tie.

A match is first to 5, 7 or 10 points.

## Files

- `rules.js`: who beats who (the single source of truth)
- `game.js`: game flow, CPU and UI
- `style.css`: the look
- `scripts/check-rules.js`: run `node scripts/check-rules.js` to confirm the rules have no contradictions
