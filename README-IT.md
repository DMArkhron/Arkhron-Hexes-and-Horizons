# ⬡ Arkhron — Hexes & Horizons — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Dipingi regni e regioni su mappe esagonali, segna i luoghi con i pin e tira per scoprire cosa trova il gruppo in ogni esagono.

## 🎯 Funzioni principali

- 🗺️ **Regioni dipinte** — Confini colorati con pennello da 1, 7 o 19 esagoni, visibili o nascosti ai giocatori.
- 📍 **Pin legati all’esagono** — Il pin e l’esagono condividono immagine, testo e visibilità. I pin funzionano anche nelle scene senza esagoni.
- 🪧 **Scheda dell’esagono** — Immagine, descrizione, governo, pericolo, segni e pin in un solo posto.
- 🔒 **Segreti** — Ogni pin ne contiene diversi, con condizione libera come "Storia CD 15". Rivelali uno alla volta.
- 📖 **Diari nativi** — Crea un diario di Foundry per ogni pin o collegane uno esistente.
- 🏷️ **24 segni** — Rovina, porto, tesoro e altri, timbrati direttamente sulla mappa.
- 🎲 **Tabelle da hexcrawl** — 17 terreni, 81 tabelle e 972 risultati, anche in un compendio. I testi sono solo in portoghese.
- 🎭 **Cast** — Le creature del tuo sistema compaiono nei risultati.
- 🌐 **Sette lingue nell’interfaccia** — Portoghese, inglese, spagnolo, russo, tedesco, francese e italiano.

## ⚙️ Compatibilità

| Requisito | Versione |
| --- | --- |
| Foundry VTT | V13 e V14 |
| Sistema di gioco | Qualsiasi |
| Griglia della scena | Esagonale per le regioni; qualsiasi per i pin |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | Facoltativo |
| Arkhron — Hexes & Horizons | 0.4.0 |

## 📦 Installazione

1. Nella schermata iniziale di Foundry apri **Moduli → Installa modulo**.
2. Incolla l’indirizzo qui sotto nel campo **Manifest URL**.
3. Fai clic su **Installa** e attendi il download.
4. Apri il tuo mondo e attiva **Arkhron - Hexes & Horizons** in **Gestisci moduli**.

```text
https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/latest/download/module.json
```

### Installazione manuale

1. Scarica lo [ZIP della versione 0.4.0](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/download/v0.4.0/module.zip).
2. Con Foundry chiuso, estrai il contenuto in `Data/modules/arkhron-hexes-horizons`.
3. Controlla che il manifesto sia in `Data/modules/arkhron-hexes-horizons/module.json`.
4. Apri Foundry e attiva il modulo nel mondo.

## 🎮 Primi passi

1. Apri una scena con griglia esagonale. Negli strumenti dei token, fai clic sul **rullo di vernice**.
2. In **Regioni**, fai clic su **Nuova regione**, scegli nome, colore e terreno e dipingi trascinando sulla mappa.
3. In **Esagoni**, scegli **Metti pin** e fai clic su un esagono. Scrivi la descrizione e i segreti.
4. Chiudi l’editor e fai clic sull’esagono per aprire la scheda, rivelare segreti o tirare un incontro.
5. Premi **Alt+M** per aprire l’Atlante, con l’elenco di tutti i pin della scena.

## 🖌️ Editor dei confini

| Scheda | A cosa serve |
| --- | --- |
| Regioni | Creare regioni, dipingere e cancellare |
| Esagoni | Modificare, mettere un pin, mostrare o nascondere e svuotare |
| Segni | Timbrare un segno sulla mappa; un altro clic lo toglie |
| Tiri | Tirare nell’esagono scelto; aprire tabelle, compendio e cast |
| Scena | Campi della scheda, esportare, importare e rimuovere |

**Terreni:** Foresta, Giungla, Pianura, Colline, Montagna, Palude, Deserto, Terre desolate, Terra vulcanica, Tundra e ghiaccio, Costa, Fiume e lago, Mare aperto, Città, Underdark (sottosuolo), Regno fatato, Regno delle ombre.

## 🧳 Se usi Map Pins

Hexes & Horizons sostituisce [Map Pins](https://github.com/DMArkhron/Arkhron-Map-Pins). Alla prima apertura del mondo mostra pin, bozze, segreti e diari trovati e chiede se può copiarli. Gli originali restano nel mondo.

1. Apri il mondo nello stesso browser o applicazione di sempre: bozze e segreti sono salvati lì.
2. Accetta la copia e controlla la mappa.
3. Disattiva Map Pins, così i pin non compaiono due volte.

Per ripetere, apri l’Atlante, fai clic sull’ingranaggio e scegli **Importa dai vecchi moduli**.

## ⚠️ Da sapere

- Bozze e segreti nascosti sono salvati solo nel browser del GM. Fanne una copia in **Scena → Esporta**.
- Il testo e l’immagine di un esagono senza pin sono salvati nella scena, dove un giocatore esperto può leggerli. Per nascondere davvero, usa un pin non pubblicato o un segreto.
- L’immagine della mappa nell’Atlante mostra ai giocatori tutta la scena, comprese le zone sotto la nebbia. Il GM decide per ogni scena, dall’ingranaggio dell’Atlante.
- Imposta la griglia prima di dipingere. Se cambia dopo, i confini si spostano.
- La lingua segue quella di Foundry. Per cambiare solo il modulo, usa **Lingua del modulo** nelle impostazioni.

## 🔌 API

```js
const api = game.modules.get("arkhron-hexes-horizons").api;
api.openAtlas(); // apre l’Atlante dei pin
api.toggleEditor(); // apre l’editor dei confini (GM)
api.roll("forest", "encounter"); // tira su una tabella del modulo (GM)
```

## 🔄 Aggiornamenti

Usa **Aggiorna** in **Moduli** nella schermata iniziale di Foundry. Leggi le note nella [pagina delle release](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases).

## 🐛 Problemi e suggerimenti

Apri una [**Issue**](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/issues) e indica, se possibile:

- Le versioni di Foundry e del modulo.
- I passaggi per riprodurre il problema.
- Uno screenshot o un messaggio della console (F12).
- Gli altri moduli attivi nel mondo.

## 👤 Crediti e licenza

**Sviluppato da DM Arkhron.** Le regioni sono ispirate a [Fronteiras por Hex](https://github.com/mestrehugorpg/fronteiras-hex) di Calangos e Catacumbas. Il codice e le tabelle sono stati scritti da zero.

[Licenza Arkhron di uso e distribuzione gratuiti v1.0](LICENSES/Arkhron.it.md)

L’uso a tavoli a pagamento o su commissione è consentito. La vendita di copie e l’accesso a pagamento al modulo richiedono autorizzazione.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
