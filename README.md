# Ultra RPS: By Paz&Genie

Rock Paper Scissors with 7 throws and a Nuke.

## Play it

- **Quick look:** open `public/index.html` in a browser. No install needed.
- **With the server:** `npm install`, then `npm start`, and open `http://localhost:3000`.

## Put it online with a password (Railway)

1. On [railway.com](https://railway.com): **New Project → Deploy from GitHub repo**, and pick this
   repository. If the code isn't on your main branch yet, choose the branch in the service's
   **Settings → Source**.
2. Open the service's **Variables** tab and add `SITE_PASSWORD` with the password you want.
3. **Settings → Networking → Generate Domain** gives you a link like `https://something.up.railway.app`.
4. Share the link and the password. Everyone types the password once, and their browser
   remembers it for 30 days. Changing `SITE_PASSWORD` logs everybody out.

Notes:
- Without `SITE_PASSWORD` the site is open to anyone with the link.
- Wrong passwords are limited to 10 tries per 15 minutes per visitor.
- Free alternative: Render's free "Web Service" tier works the same way (build `npm install`,
  start `npm start`, add `SITE_PASSWORD` under Environment). It goes to sleep after 15 idle minutes,
  so the first visit then takes about a minute to wake up.
- A static host such as GitHub Pages can't check a password, so use one of the above.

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

**☢️ Nuke:** unlocked by winning 3 throws in a row (a tie or loss resets the streak). It beats everything and always scores. Nuke vs Nuke is a tie.

- Every 3 wins in a row earns another Nuke, and they stack: win 6 in a row and you hold 2.
- Only one Nuke can be thrown per throw. Using one resets your streak, and that win doesn't count toward the next streak.
- Unused Nukes are lost when the match ends; every match starts with none.
- The CPU plays by the same rules.

A match is first to 3, 5, 7 or 10 points. First-to-3 games have no Nuke, since 3 wins in a row already ends the match.

## Files

```
public/index.html        the page
public/rules.js          who beats who (the single source of truth)
public/game.js           game flow, CPU and UI
public/style.css         the look (and the password page)
public/scene.svg         the faint "Incoming Nuke!" background scene
server/index.js          web server
server/auth.js           optional site password (SITE_PASSWORD)
scripts/check-rules.js   `npm test`: confirms the rules have no contradictions
```
