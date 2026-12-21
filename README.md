# Ultra RPS: By Paz&Genie

Rock Paper Scissors with 7 objects and a Nuke. Play the Bot (easy, medium or hard) or a friend online.

## Play it

- **With the server (everything works):** `npm install`, then `npm start`, and open `http://localhost:3000`.
- **Quick look:** open `public/index.html` in a browser. The Bot works; playing a friend needs the server.

## Playing a friend

Press **Play a Friend**, type your name, and send the link it gives you. When your friend opens it
and types their name, the game starts for both of you. The server keeps the clock and the score.
If someone's connection drops (or they reload the page), the game pauses for up to 2 minutes while
they come back. A waiting link stays open for 15 minutes. Keep the server at **1 replica**: games live
in its memory, so a restart ends games in progress.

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

Each turn the game says **Rock! Paper! Scissors! Shoot!** You pick on **Shoot!**: you have 2 seconds,
and you can't pick early or change your pick. Not picking in time gives the other player the point
(it counts as a win for their streak). If nobody picks, nobody scores.

Every object beats 3 and loses to 3. Rock, Paper and Scissors keep their classic triangle, and every
other matchup has a real-world reason:

| Object | Beats (and how) | Loses to |
|---|---|---|
| 🪨 Rock | smashes Scissors · blunts Knife · on the track, derails Bullet Train | Paper, Bouncy Castle, Dinosaur |
| 📄 Paper | covers Rock · clogs Bouncy Castle's air blower · covers Bullet Train's windscreen | Scissors, Knife, Dinosaur |
| ✂️ Scissors | cut Paper · pop Bouncy Castle · grab Knife's blade and twist it away | Rock, Dinosaur, Bullet Train |
| 🏰 Bouncy Castle | Rock bounces right off it · traps Dinosaur (tiny arms, can't climb out) · cushions Bullet Train to a stop | Paper, Scissors, Knife |
| 🔪 Knife | slices Paper · pops Bouncy Castle · stabs Dinosaur's foot | Rock, Scissors, Bullet Train |
| 🦖 Dinosaur | shreds Paper · stomps Scissors · swallows Rock whole (real dinosaurs swallowed stones) | Bouncy Castle, Knife, Bullet Train |
| 🚄 Bullet Train | flattens Dinosaur · runs over Knife · runs over Scissors | Rock, Paper, Bouncy Castle |

**Why Scissors and Knife don't match.** Both are blades, so they get the same result against Paper
and the Bouncy Castle (both cut or pop them), Rock (both get blunted) and the Bullet Train (both get
run over). In a balanced game they must differ against one more object, so it comes down to what
each blade has that the other doesn't: the Knife has a sharp point, so it can stab the Dinosaur's
foot (Scissors can't stab, so the Dinosaur stomps them), and Scissors have two blades, so they can
grab the Knife's blade and twist it away (a single blade can't grab anything).

**☢️ Nuke:** unlocked by winning 3 turns in a row (a tie or loss resets the streak). It beats everything and always scores. Nuke vs Nuke is a tie.

- Every 3 wins in a row earns another Nuke, and they stack: win 6 in a row and you hold 2.
- Only one Nuke can be used per turn. Using one resets your streak, and that win doesn't count toward the next streak.
- Unused Nukes are lost when the match ends; every match starts with none.
- The Bot and your friend play by the same rules.

A match is first to anything from 3 to 21 points. First-to-3 games have no Nuke, since 3 wins in a row already ends the match.

**Bot levels:** Easy picks at random and sometimes freezes. Medium sometimes reads your habits and
uses its Nukes at key moments. Hard reads your habits most of the time, never misses, and uses a Nuke
to stop your streak or to close out the match.

## Files

```
public/index.html        the page
public/rules.js          who beats who (the single source of truth)
public/match.js          scoring, streaks, Nukes and turn timing (shared with the server)
public/game.js           the game screen, the Bot, and the online client
public/style.css         the look (and the password page)
public/scene.svg         the faint "Incoming Nuke!" background scene
public/icons/            the cartoon pictures of each object (plus the Nuke, fist and burst)
server/index.js          web server + live connection (Socket.IO)
server/rooms.js          two-player games: links, the shared clock, rematches, reconnects
server/auth.js           optional site password (SITE_PASSWORD)
scripts/check-rules.js   confirms the rules have no contradictions
scripts/check-match.js   checks scoring, Nukes and too-slow points (`npm test` runs both)
```
