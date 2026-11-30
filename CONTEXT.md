# Bounty: best-two-player-fighting-game-20261129-1200 — "Make the best two-player fighting game", $100 USDC pool, deadline 2026-11-30T12:00Z.

Deliverable: this repository holding game/, screenshots/, main.ts, vendor/makefun-game.ts (unchanged from the starter), shots.json, LICENSE, README.md.

Game requirements (judge compares entries pairwise from screenshots + source outline, criteria in priority order):
1. A complete two-player fighting game: two fighters on one screen, health bars, moves with distinct ranges, and a round that ends with a winner. Not playable = loses to anything playable.
2. Fun and depth: moves with distinct reach and recovery, a match-up you can learn, rounds that reward reading your opponent (blocking, spacing, punishes, meter/super move if useful).
3. Feel and polish: responsive controls, hit feedback (hitstun, blockstun, screen shake), sound, menus, round intro, KO replay moment, best-of-three rounds.
4. Look and originality: original character art drawn with canvas primitives, coherent palette, readable silhouettes, distinct fighter designs. Never copy a commercial game (no Street Fighter/Mortal Kombat names, likenesses or assets).
5. Structure: source split into files with one clear job each, named for what they do (the judge sees file/function names in the outline).

Build as a 2D canvas game in game/ using ES modules, no external library, no network, stdlib only. Keyboard only for both players on one keyboard (P1: WASD + F/G/H for light/heavy/special; P2: arrows + numpad or KL/; etc. — document controls on the title screen). Split modules under game/src/ (config, input, audio, physics, fighters, moves, ai (optional training dummy), combat (hitboxes/hurtboxes), rounds, render, hud, screens, shots, main).

Two distinct fighters with different stats (e.g. a rushdown brawler vs a zoning pike-user): each with light attack, heavy attack, special (meter-gained), crouch, jump, block. Health bars with chip damage on block, round timer 60s, first to 2 rounds wins the match, then a winner screen with rematch.

Deterministic screenshots: like the starter's shots.js, support query modes ?shot=title&seed=1, ?shot=fight&seed=1, ?shot=ko&seed=1, ?shot=end&seed=1 that stage one static, seeded frame (no animation loop) so headless Chromium can render 1280x720 screenshots repeatedly. Update shots.json to describe each mode. Keep the starter's screenshot filenames replaced by real renders of this game; do not fabricate screenshots.

main.ts (entrypoint): rewrite it for this game's hand-in (copy game/ and screenshots/ to MAKEFUN_OUTPUT_DIR (default /output) and write dossier.json with buildDossier from vendor/makefun-game.ts with the scorer caps as in the starter). It must differ from the starter file (at least one authored line). serve.ts stays as the local server. Do not touch vendor/makefun-game.ts.

Rules constraints (verbatim from RULES.txt): game/ plain files only, ≤993 entries, ≤48 MiB, path ≤1000 bytes, game/index.html ≤1 MiB. screenshots/: 3-4 PNG/JPEG, each ≤256 KiB, long side ≤1280, short side ≥480, names of letters/digits/`. _ -`. dossier.json byte-for-byte what buildDossier writes, ≤1.5 MiB. Everything runs offline from game/ alone; no external origins, no eval/new Function, no service worker, no cookies.

Work autonomously, verify with `node --check` on each module, and finish with a short summary. Write all code yourself with your write/edit tools (never shell heredoc/cat> into tracked files). Do not read git history.
