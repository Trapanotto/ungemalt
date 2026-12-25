# Ungemalt

**Ida und das vergessene Bilderbuch** – ein kurzes 3D-Märchenabenteuer im Browser (ein Kapitel, etwa 10–15 Minuten).

**[▶ Jetzt spielen](https://trapanotto.github.io/ungemalt/)**

Ida kehrt in das Bilderbuch zurück, das sie als Kind für ihren Bruder Jonas gemalt hat. Tinte hat die Farben verschluckt. Mit Feder und Farbe malt sie die Welt wieder bunt, bis zur letzten Seite, auf der ein Hirsch ohne Gesicht wartet.

## Steuerung

| | Tastatur und Maus | Gamepad |
|---|---|---|
| Laufen | W A S D | Linker Stick |
| Umsehen | Maus | Rechter Stick |
| Springen, halten zum Schweben | Leertaste | A |
| Ausweichen | Umschalt | B |
| Federhieb | Linksklick | X |
| Farbe verspritzen | Rechtsklick | RT |
| Anvisieren | Q | LT |
| Zeichnen | E | Y |
| Pause | Esc | Menü |

Braucht einen aktuellen Desktop-Browser mit WebGL 2 und eine ordentliche Grafikkarte. Nicht für Handys gedacht. Beim ersten Start werden rund 25 MB geladen. Mit `?nolock` an der Adresse bleibt die Maus frei.

## Entwickeln

`npm install`, dann `npm run dev`. Mehr dazu in [LIESMICH.md](LIESMICH.md). Gebaut mit [three.js](https://threejs.org) und [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh); Landschaft, Figuren, Musik und Geräusche entstehen vollständig aus Code.

Die fertige Fassung liegt im Zweig `gh-pages`.
