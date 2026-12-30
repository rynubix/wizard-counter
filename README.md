# Wizard score companion

A score sheet for the card game Wizard, for 3 to 6 players. One person keeps score on one device.
It tracks each round's trump color, every player's prediction, the tricks they won, and the points.

It is a plain static site with no build step. The game is saved in the browser it is played in.

- `rules.js`: rounds, points and totals
- `app.js`: the screens
- `sw.js`: lets it run without a connection after the first visit

The fonts in `fonts/` (Grenze Gotisch, Alegreya Sans) are under the SIL Open Font License.
