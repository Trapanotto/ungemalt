# Ungemalt – Ida und das vergessene Bilderbuch

Spielen (fertige Fassung): `npm run build`, dann `npm run preview` und http://localhost:5184 öffnen.
Entwickeln: `npm run dev` (gleicher Port, also nicht gleichzeitig mit `preview`).

- `src/world` Landschaft, Pflanzen, Wasser, letzte Seite · `src/game` Ida, Gegner, Hirsch, Ablauf, Ton, Menüs · `src/engine` Licht, Schatten, Malfilter
- `npm run bake` rechnet Gelände, Bäume, Ida und Hirsch neu nach `public/assets` (dauert einige Minuten)
- `tools/playtest.mjs` spielt die vier Abschnitte A bis D automatisch durch, `tools/flick.mjs` misst Flimmern in Folgebildern. Beide brauchen den Dev-Server und einen Testbrowser: `node tools/browserd.mjs <ordner>/ws.txt`
- `tools/film.mjs` schreibt beim automatischen Durchspielen Bilderbögen mit (z. B. `node tools/film.mjs <ordner> C bogen.jpg 2 3 15`).
- `tools/novice.mjs` lässt einen ungeschickten Spieler kämpfen und zeigt Tode und Dauer (`node tools/novice.mjs <ordner> .3 3`).
- `tools/webcheck.mjs` öffnet eine veröffentlichte Fassung wie ein Besucher und meldet Fehler (`node tools/webcheck.mjs <adresse> <bild.jpg>`).

## Testregel: Maus nie einfangen
Automatische Tests laufen nur headless. Im sichtbaren Browser nur mit `?nolock` (Spiel in Echtzeit, Umsehen mit gedrückter Maustaste) oder `?test` (Steuerung über `__g.sim`) testen; beide fangen die Maus nie ein.
