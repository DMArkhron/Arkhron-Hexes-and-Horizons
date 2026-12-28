# ⬡ Arkhron — Hexes & Horizons — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Peignez royaumes et régions sur des cartes hexagonales, marquez les lieux avec des pins et tirez au sort ce que le groupe trouve dans chaque hexagone.

## 🎯 Fonctionnalités principales

- 🗺️ **Régions peintes** — Frontières colorées avec un pinceau de 1, 7 ou 19 hexagones, visibles ou masquées pour les joueurs.
- 📍 **Pins liés à l’hexagone** — Le pin et l’hexagone partagent image, texte et visibilité. Les pins fonctionnent aussi dans les scènes sans hexagones.
- 🪧 **Fiche de l’hexagone** — Image, description, gouvernement, danger, repères et pins au même endroit.
- 🔒 **Secrets** — Chaque pin en contient plusieurs, avec une condition libre comme « Histoire DD 15 ». Révélez-les un par un.
- 📖 **Journaux natifs** — Créez un journal Foundry pour chaque pin ou liez-en un existant.
- 🏷️ **24 repères** — Ruine, port, trésor et d’autres, tamponnés directement sur la carte.
- 🎲 **Tables d’hexcrawl** — 17 terrains, 81 tables et 972 résultats, aussi dans un compendium. Les textes sont uniquement en portugais.
- 🎭 **Distribution** — Les créatures de votre système apparaissent dans les résultats.
- 🌐 **Sept langues d’interface** — Portugais, anglais, espagnol, russe, allemand, français et italien.

## ⚙️ Compatibilité

| Prérequis | Version |
| --- | --- |
| Foundry VTT | V13 et V14 |
| Système de jeu | Tous |
| Grille de la scène | Hexagonale pour les régions ; toutes pour les pins |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | Facultatif |
| Arkhron — Hexes & Horizons | 0.4.1 |

## 📦 Installation

1. Sur l’écran d’accueil de Foundry, ouvrez **Modules → Installer un module**.
2. Collez l’adresse ci-dessous dans le champ **Manifest URL**.
3. Cliquez sur **Installer** et attendez le téléchargement.
4. Ouvrez votre monde et activez **Arkhron - Hexes & Horizons** dans **Gérer les modules**.

```text
https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/latest/download/module.json
```

### Installation manuelle

1. Téléchargez le [ZIP de la version 0.4.1](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/download/v0.4.1/module.zip).
2. Foundry fermé, extrayez le contenu dans `Data/modules/arkhron-hexes-horizons`.
3. Vérifiez que le manifeste se trouve dans `Data/modules/arkhron-hexes-horizons/module.json`.
4. Ouvrez Foundry et activez le module dans le monde.

## 🎮 Premiers pas

1. Ouvrez une scène avec une grille hexagonale. Dans les outils de jeton, cliquez sur le **rouleau de peinture**.
2. Dans **Régions**, cliquez sur **Nouvelle région**, choisissez nom, couleur et terrain, puis peignez en faisant glisser sur la carte.
3. Dans **Hexagones**, choisissez **Placer un pin** et cliquez sur un hexagone. Écrivez la description et les secrets.
4. Fermez l’éditeur et cliquez sur l’hexagone pour ouvrir sa fiche, révéler des secrets ou tirer une rencontre.
5. Appuyez sur **Alt+M** pour ouvrir l’Atlas, qui liste tous les pins de la scène.

## 🖌️ Éditeur de frontières

| Onglet | À quoi ça sert |
| --- | --- |
| Régions | Créer des régions, peindre et effacer |
| Hexagones | Modifier, placer un pin, montrer ou masquer, et vider |
| Repères | Tamponner un repère sur la carte ; un autre clic l’enlève |
| Tirages | Tirer dans l’hexagone cliqué ; ouvrir tables, compendium et distribution |
| Scène | Champs de la fiche, export, import et retrait |

**Terrains:** Forêt, Jungle, Plaine, Collines, Montagne, Marais, Désert, Terres dévastées, Terre volcanique, Toundra et glace, Côte, Rivière et lac, Haute mer, Ville, Outreterre, Royaume féerique, Royaume des ombres.

## 🧳 Si vous utilisez Map Pins

Hexes & Horizons remplace [Map Pins](https://github.com/DMArkhron/Arkhron-Map-Pins). À la première ouverture du monde, il montre les pins, brouillons, secrets et journaux trouvés et demande s’il peut les copier. Les originaux restent dans le monde.

1. Ouvrez le monde dans le même navigateur ou la même application que d’habitude : les brouillons et secrets y sont stockés.
2. Acceptez la copie et vérifiez la carte.
3. Désactivez Map Pins pour que les pins n’apparaissent pas en double.

Pour recommencer, ouvrez l’Atlas, cliquez sur l’engrenage et choisissez **Importer des anciens modules**.

## ⚠️ À savoir

- Les brouillons et secrets masqués ne sont stockés que dans le navigateur du MJ. Sauvegardez-les dans **Scène → Exporter**.
- Le texte et l’image d’un hexagone sans pin sont stockés dans la scène, où un joueur averti peut les lire. Pour vraiment cacher, utilisez un pin non publié ou un secret.
- L’image de la carte dans l’Atlas montre toute la scène aux joueurs, y compris sous le brouillard. Le MJ décide pour chaque scène, via l’engrenage de l’Atlas.
- Réglez la grille avant de peindre. Si elle change ensuite, les frontières se décalent.
- La langue suit celle de Foundry. Pour ne changer que le module, utilisez **Langue du module** dans les paramètres.

## 🔌 API

```js
const api = game.modules.get("arkhron-hexes-horizons").api;
api.openAtlas(); // ouvre l’Atlas des pins
api.toggleEditor(); // ouvre l’éditeur de frontières (MJ)
api.roll("forest", "encounter"); // tire sur une table du module (MJ)
```

## 🔄 Mises à jour

Utilisez **Mettre à jour** dans **Modules** sur l’écran d’accueil de Foundry. Consultez les notes sur la [page des releases](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases).

## 🐛 Problèmes et suggestions

Ouvrez une [**Issue**](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/issues) et indiquez si possible :

- Les versions de Foundry et du module.
- Les étapes pour reproduire le problème.
- Une capture d’écran ou un message de la console (F12).
- Les autres modules actifs dans le monde.

## 👤 Crédits et licence

**Développé par DM Arkhron.** Les régions s’inspirent de [Fronteiras por Hex](https://github.com/mestrehugorpg/fronteiras-hex), de Calangos e Catacumbas. Le code et les tables ont été écrits à partir de zéro.

[Licence Arkhron d’utilisation et de distribution gratuites v1.0](LICENSES/Arkhron.fr.md)

L’utilisation à des tables payantes ou sur commande est autorisée. La vente de copies et l’accès payant au module nécessitent une autorisation.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
