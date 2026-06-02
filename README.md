# Wimmel Lab

Wimmel Lab ist ein statisches Browser-Game für Games Lab von Sawazki Electronics. Es kombiniert ein Wimmelbild-Suchspiel mit kleinen Inventar-Rätseln und einer Three.js-3D-Schatzkiste.

## Live-Seiten

- Wimmel Lab: https://jakobsawazki.github.io/wimmel-lab/
- Games Lab: https://jakobsawazki.github.io/games-lab/

## Spielidee

- Gegenstände im Wimmelbild finden.
- Gefundene Gegenstände landen im Inventar.
- Der Schlüssel öffnet die Schatzkiste im Bild.
- Karte, Zahnrad, Kristalllinse und Energiezelle lösen das Relikt-Rätsel.
- Das Finale aktiviert eine 3D-Schatzkiste im Hintergrund.

## Assets

- `assets/wimmel-lab-scene.png`: generiertes Wimmelbild mit Suchobjekten.
- `assets/wimmel-lab-logo.png`: generiertes Rasterlogo für Wimmel Lab.

Die Bildassets wurden als Rasterbilder generiert und lokal ins Projekt übernommen.

## Lokale Vorschau

```powershell
cd "G:\Meine Ablage\Codex\wimmel-lab"
python -m http.server 4187 --bind 127.0.0.1
```

Danach öffnen:

```text
http://127.0.0.1:4187/
```

## Technischer Aufbau

- Plain HTML, CSS und JavaScript.
- Three.js wird per Import Map von `https://unpkg.com/three@0.165.0/build/three.module.js` geladen.
- GitHub Pages kann direkt aus dem `main`-Branch-Root deployen.

## Versionszustände

| Version | Commit | Inhalt |
| --- | --- | --- |
| v0.1 | aktueller Stand | Erstes Wimmelbild-Suchspiel mit Inventar, Rätseln und 3D-Schatzkiste |
