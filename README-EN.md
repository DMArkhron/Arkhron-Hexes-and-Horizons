# ⬡ Arkhron — Hexes & Horizons — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Paint realms and regions on hex maps, mark places with pins and roll for what the party finds in each hex.

## 🎯 Key features

- 🗺️ **Painted regions** — Colored borders with a 1, 7 or 19 hex brush, shown to or hidden from players.
- 📍 **Pins linked to the hex** — The pin and the hex share image, text and visibility. Pins also work in scenes without hexes.
- 🪧 **Hex card** — Image, description, rule, danger, marks and pins in one place.
- 🔒 **Secrets** — Each pin holds several, with a free condition such as "History DC 15". Reveal them one at a time.
- 📖 **Native journals** — Create a Foundry journal for each pin or link an existing one.
- 🏷️ **24 marks** — Ruin, port, treasure and more, stamped straight onto the map.
- 🎲 **Hexcrawl tables** — 17 terrains, 81 tables and 972 results, also in a compendium. The texts are in Portuguese only.
- 🎭 **Cast** — Creatures from your own game system appear in the rolled results.
- 🌐 **Seven interface languages** — Portuguese, English, Spanish, Russian, German, French and Italian.

## ⚙️ Compatibility

| Requirement | Version |
| --- | --- |
| Foundry VTT | V13 and V14 |
| Game system | Any |
| Scene grid | Hexagonal for regions; any for pins |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | Optional |
| Arkhron — Hexes & Horizons | 0.4.1 |

## 📦 Installation

1. On the Foundry setup screen, open **Add-on Modules → Install Module**.
2. Paste the address below into the **Manifest URL** field.
3. Click **Install** and wait for the download.
4. Open your world and enable **Arkhron - Hexes & Horizons** in **Manage Modules**.

```text
https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/latest/download/module.json
```

### Manual installation

1. Download the [version 0.4.1 ZIP](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/download/v0.4.1/module.zip).
2. With Foundry closed, extract its contents to `Data/modules/arkhron-hexes-horizons`.
3. Check that the manifest is at `Data/modules/arkhron-hexes-horizons/module.json`.
4. Open Foundry and enable the module in your world.

## 🎮 Getting started

1. Open a scene with a hex grid. In the Token controls, click the **paint roller**.
2. In **Regions**, click **New region**, choose a name, color and terrain, and paint by dragging on the map.
3. In **Hexes**, choose **Place pin** and click a hex. Write the description and the secrets.
4. Close the editor and click the hex to open its card, reveal secrets or roll an encounter.
5. Press **Alt+M** to open the Atlas, which lists every pin in the scene.

## 🖌️ Frontier editor

| Tab | What it does |
| --- | --- |
| Regions | Create regions, paint and erase |
| Hexes | Edit, place a pin, show or hide, and clear |
| Marks | Stamp a mark on the map; click again to remove it |
| Rolls | Roll in the clicked hex; open tables, compendium and cast |
| Scene | Card fields, export, import and remove |

**Terrains:** Forest, Jungle, Plains, Hills, Mountains, Swamp, Desert, Wasteland, Volcanic land, Tundra and ice, Coast, River and lake, Open sea, City, Underdark, Fey realm, Shadow realm.

## 🧳 Coming from Map Pins

Hexes & Horizons replaces [Map Pins](https://github.com/DMArkhron/Arkhron-Map-Pins). When you first open the world, it shows the pins, drafts, secrets and journals it found and asks whether to copy them. The originals stay in the world.

1. Open the world in the same browser or app as always: drafts and secrets are stored there.
2. Accept the copy and check the map.
3. Disable Map Pins so the pins are not drawn twice.

To run it again, open the Atlas, click the gear and choose **Bring from the old modules**.

## ⚠️ Good to know

- Drafts and hidden secrets are stored only in the GM’s browser. Back them up in **Scene → Export**.
- The text and image of a hex without a pin are stored in the scene, where a tech-savvy player can read them. To truly hide something, use an unpublished pin or a secret.
- The map image in the Atlas shows players the whole scene, including areas under the fog. The GM decides per scene, from the Atlas gear.
- Set up the grid before painting. If it changes later, the borders shift.
- The language follows Foundry. To change only the module, use **Module language** in the settings.

## 🔌 API

```js
const api = game.modules.get("arkhron-hexes-horizons").api;
api.openAtlas(); // opens the pin Atlas
api.toggleEditor(); // opens the frontier editor (GM)
api.roll("forest", "encounter"); // rolls on a module table (GM)
```

## 🔄 Updates

Use **Update** in **Add-on Modules** on the Foundry setup screen. See the notes on the [releases page](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases).

## 🐛 Issues and suggestions

Open an [**Issue**](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/issues) and include, when possible:

- Your Foundry and module versions.
- The steps to reproduce the problem.
- A screenshot or console message (F12).
- The other active modules in the world.

## 👤 Credits and license

**Developed by DM Arkhron.** The regions are inspired by [Fronteiras por Hex](https://github.com/mestrehugorpg/fronteiras-hex) by Calangos e Catacumbas. The code and tables were written from scratch.

[Arkhron free use and distribution license v1.0](LICENSES/Arkhron.en.md)

Use at paid and commissioned tables is allowed. Selling copies or charging for access to the module requires authorization.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
