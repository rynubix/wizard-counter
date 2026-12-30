<img src="logo.svg" alt="" width="120">

# Wizard score companion

A score sheet for the card game Wizard, for 3 to 6 players. One person keeps score on one device.
It tracks each round's trump color, every player's prediction, the tricks they won, and the points.

It knows the published editions and their special cards, speaks English and German, and keeps every game.

It is a plain static site with no build step. Games are saved in the browser they are played in.

- `rules.js`: editions, rounds, points and totals
- `stats.js`: awards and player stats
- `chart.js`: the points graph
- `i18n.js`: all words, in English and German
- `app.js`: the screens
- `guide.js`: the rules explainer, in both languages
- `fx.js`: button animations
- `sw.js`: lets it run without a connection after the first visit

The fonts in `fonts/` (Grenze Gotisch, Alegreya Sans) are under the SIL Open Font License.
