# ⬡ Arkhron — Hexes & Horizons — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Male Reiche und Regionen auf Hexkarten, markiere Orte mit Pins und würfle aus, was die Gruppe in jedem Hex findet.

## 🎯 Hauptfunktionen

- 🗺️ **Gemalte Regionen** — Farbige Grenzen mit einem Pinsel für 1, 7 oder 19 Hexfelder, für Spieler sichtbar oder verborgen.
- 📍 **Pins am Hexfeld** — Pin und Hexfeld teilen sich Bild, Text und Sichtbarkeit. Pins funktionieren auch in Szenen ohne Hexfelder.
- 🪧 **Hex-Karte** — Bild, Beschreibung, Herrschaft, Gefahr, Marken und Pins an einem Ort.
- 🔒 **Geheimnisse** — Jeder Pin fasst mehrere, mit freier Bedingung wie „Geschichte SG 15“. Enthülle sie einzeln.
- 📖 **Native Journale** — Erstelle für jeden Pin ein Foundry-Journal oder verknüpfe ein vorhandenes.
- 🏷️ **24 Marken** — Ruine, Hafen, Schatz und mehr, direkt auf die Karte gestempelt.
- 🎲 **Hexcrawl-Tabellen** — 17 Geländearten, 81 Tabellen und 972 Ergebnisse, auch als Kompendium. Die Texte gibt es nur auf Portugiesisch.
- 🎭 **Besetzung** — Kreaturen aus deinem Spielsystem erscheinen in den Ergebnissen.
- 🌐 **Sieben Sprachen in der Oberfläche** — Portugiesisch, Englisch, Spanisch, Russisch, Deutsch, Französisch und Italienisch.

## ⚙️ Kompatibilität

| Voraussetzung | Version |
| --- | --- |
| Foundry VTT | V13 und V14 |
| Spielsystem | Beliebig |
| Raster der Szene | Hexagonal für Regionen; beliebig für Pins |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | Optional |
| Arkhron — Hexes & Horizons | 0.4.1 |

## 📦 Installation

1. Öffne im Startbildschirm von Foundry **Module → Modul installieren**.
2. Füge die Adresse unten in das Feld **Manifest URL** ein.
3. Klicke auf **Installieren** und warte den Download ab.
4. Öffne deine Welt und aktiviere **Arkhron - Hexes & Horizons** unter **Module verwalten**.

```text
https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/latest/download/module.json
```

### Manuelle Installation

1. Lade das [ZIP der Version 0.4.1](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/download/v0.4.1/module.zip) herunter.
2. Entpacke den Inhalt bei geschlossenem Foundry nach `Data/modules/arkhron-hexes-horizons`.
3. Prüfe, ob das Manifest unter `Data/modules/arkhron-hexes-horizons/module.json` liegt.
4. Öffne Foundry und aktiviere das Modul in der Welt.

## 🎮 Erste Schritte

1. Öffne eine Szene mit Hexraster. Klicke in den Token-Werkzeugen auf die **Farbrolle**.
2. Klicke unter **Regionen** auf **Neue Region**, wähle Name, Farbe und Gelände und male durch Ziehen auf der Karte.
3. Wähle unter **Hexfelder** die Option **Pin setzen** und klicke auf ein Hexfeld. Schreibe Beschreibung und Geheimnisse.
4. Schließe den Editor und klicke auf das Hexfeld, um seine Karte zu öffnen, Geheimnisse zu enthüllen oder eine Begegnung zu würfeln.
5. Drücke **Alt+M**, um den Atlas mit allen Pins der Szene zu öffnen.

## 🖌️ Grenzeditor

| Reiter | Wofür |
| --- | --- |
| Regionen | Regionen anlegen, malen und löschen |
| Hexfelder | Bearbeiten, Pin setzen, zeigen oder verbergen und leeren |
| Marken | Eine Marke auf die Karte stempeln; ein weiterer Klick entfernt sie |
| Würfe | Im angeklickten Hexfeld würfeln; Tabellen, Kompendium und Besetzung öffnen |
| Szene | Kartenfelder, Export, Import und Entfernen |

**Geländearten:** Wald, Dschungel, Ebene, Hügel, Gebirge, Sumpf, Wüste, Ödland, Vulkanland, Tundra und Eis, Küste, Fluss und See, Offenes Meer, Stadt, Unterreich, Feenreich, Schattenreich.

## 🧳 Umstieg von Map Pins

Hexes & Horizons ersetzt [Map Pins](https://github.com/DMArkhron/Arkhron-Map-Pins). Beim ersten Öffnen der Welt zeigt es gefundene Pins, Entwürfe, Geheimnisse und Journale und fragt, ob es sie kopieren darf. Die Originale bleiben in der Welt.

1. Öffne die Welt im gewohnten Browser oder in der gewohnten App: Entwürfe und Geheimnisse sind dort gespeichert.
2. Stimme der Kopie zu und prüfe die Karte.
3. Deaktiviere Map Pins, damit die Pins nicht doppelt erscheinen.

Zum Wiederholen öffne den Atlas, klicke auf das Zahnrad und wähle **Aus den alten Modulen übernehmen**.

## ⚠️ Hinweise

- Entwürfe und verborgene Geheimnisse liegen nur im Browser der Spielleitung. Sichere sie unter **Szene → Exportieren**.
- Text und Bild eines Hexfelds ohne Pin liegen in der Szene, wo technisch versierte Spieler sie lesen können. Um etwas wirklich zu verbergen, nutze einen unveröffentlichten Pin oder ein Geheimnis.
- Das Kartenbild im Atlas zeigt den Spielern die ganze Szene, auch unter dem Nebel. Die Spielleitung entscheidet das pro Szene über das Zahnrad im Atlas.
- Richte das Raster vor dem Malen ein. Ändert es sich später, verschieben sich die Grenzen.
- Die Sprache folgt Foundry. Um nur das Modul umzustellen, nutze **Modulsprache** in den Einstellungen.

## 🔌 API

```js
const api = game.modules.get("arkhron-hexes-horizons").api;
api.openAtlas(); // öffnet den Pin-Atlas
api.toggleEditor(); // öffnet den Grenzeditor (Spielleitung)
api.roll("forest", "encounter"); // würfelt auf einer Modultabelle (Spielleitung)
```

## 🔄 Aktualisierungen

Nutze **Aktualisieren** unter **Module** im Startbildschirm von Foundry. Die Hinweise stehen auf der [Release-Seite](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases).

## 🐛 Probleme und Vorschläge

Eröffne ein [**Issue**](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/issues) und gib nach Möglichkeit an:

- Die Versionen von Foundry und dem Modul.
- Die Schritte zum Nachstellen des Problems.
- Einen Screenshot oder eine Konsolenmeldung (F12).
- Die anderen aktiven Module der Welt.

## 👤 Mitwirkende und Lizenz

**Entwickelt von DM Arkhron.** Die Regionen sind von [Fronteiras por Hex](https://github.com/mestrehugorpg/fronteiras-hex) von Calangos e Catacumbas inspiriert. Code und Tabellen wurden von Grund auf neu geschrieben.

[Arkhron-Lizenz zur kostenlosen Nutzung und Verbreitung v1.0](LICENSES/Arkhron.de.md)

Die Nutzung an bezahlten und beauftragten Tischen ist erlaubt. Der Verkauf von Kopien und Gebühren für den Zugang zum Modul erfordern eine Genehmigung.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
