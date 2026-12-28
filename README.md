# ⬡ Arkhron — Hexes & Horizons — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Pinte reinos e regiões em mapas hexagonais, marque lugares com pins e sorteie o que o grupo encontra em cada hexágono.

## 🎯 Principais recursos

- 🗺️ **Regiões pintadas** — Fronteiras coloridas com pincel de 1, 7 ou 19 hexágonos, visíveis ou ocultas para os jogadores.
- 📍 **Pins ligados ao hexágono** — O pin e o hexágono dividem imagem, texto e visibilidade. Os pins também funcionam em cenas sem hexágonos.
- 🪧 **Card do hexágono** — Imagem, descrição, governo, perigo, marcas e pins em um só lugar.
- 🔒 **Segredos** — Cada pin guarda vários, com condição livre, como "História CD 15". Revele um por vez.
- 📖 **Diários nativos** — Crie um diário do Foundry para cada pin ou vincule um existente.
- 🏷️ **24 marcas** — Ruína, porto, tesouro e outras, carimbadas direto no mapa.
- 🎲 **Tabelas de hexcrawl** — 17 terrenos, 81 tabelas e 972 resultados, também em um compêndio. Os textos estão só em português.
- 🎭 **Elenco** — As criaturas do seu sistema aparecem nos resultados sorteados.
- 🌐 **Sete idiomas na interface** — Português, inglês, espanhol, russo, alemão, francês e italiano.

## ⚙️ Compatibilidade

| Requisito | Versão |
| --- | --- |
| Foundry VTT | V13 e V14 |
| Sistema de jogo | Qualquer um |
| Grade da cena | Hexagonal para as regiões; qualquer uma para os pins |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | Opcional |
| Arkhron — Hexes & Horizons | 0.4.1 |

## 📦 Instalação

1. Na tela inicial do Foundry, abra **Módulos Adicionais → Instalar Módulo**.
2. Cole o endereço abaixo no campo **Manifest URL**.
3. Clique em **Instalar** e aguarde o download.
4. Abra o mundo e ative o **Arkhron - Hexes & Horizons** em **Gerenciar Módulos**.

```text
https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/latest/download/module.json
```

### Instalação manual

1. Baixe o [ZIP da versão 0.4.1](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/download/v0.4.1/module.zip).
2. Com o Foundry fechado, extraia o conteúdo para `Data/modules/arkhron-hexes-horizons`.
3. Confira se o manifesto está em `Data/modules/arkhron-hexes-horizons/module.json`.
4. Abra o Foundry e ative o módulo no mundo.

## 🎮 Primeiros passos

1. Abra uma cena com grade hexagonal. Nos controles de Token, clique no **rolo de pintura**.
2. Em **Regiões**, clique em **Nova região**, escolha nome, cor e terreno e pinte arrastando no mapa.
3. Em **Hexágonos**, escolha **Pôr pin** e clique em um hexágono. Escreva a descrição e os segredos.
4. Feche o editor e clique no hexágono para abrir o card, revelar segredos ou sortear um encontro.
5. Pressione **Alt+M** para abrir o Atlas, com a lista de todos os pins da cena.

## 🖌️ Editor de fronteiras

| Aba | Para quê |
| --- | --- |
| Regiões | Criar regiões, pintar e apagar |
| Hexágonos | Editar, pôr pin, mostrar ou ocultar e limpar |
| Marcas | Carimbar uma marca no mapa; clicar de novo tira |
| Sorteios | Sortear no hexágono clicado; abrir tabelas, compêndio e elenco |
| Cena | Campos do card, exportar, importar e remover |

**Terrenos:** Floresta, Selva, Planície, Colinas, Montanha, Pântano, Deserto, Terras devastadas, Terra vulcânica, Tundra e gelo, Costa, Rio e lago, Mar aberto, Cidade, Underdark (subterrâneo), Reino feérico, Reino sombrio.

## 🧳 Quem usa o Map Pins

O Hexes & Horizons substitui o [Map Pins](https://github.com/DMArkhron/Arkhron-Map-Pins). Na primeira abertura, ele mostra os pins, rascunhos, segredos e diários que encontrou e pergunta se pode copiar. Os originais continuam no mundo.

1. Abra o mundo no mesmo navegador ou aplicativo de sempre: rascunhos e segredos ficam guardados nele.
2. Aceite a cópia e confira o mapa.
3. Desative o Map Pins, para os pins não aparecerem em dobro.

Para repetir, abra o Atlas, clique na engrenagem e escolha **Trazer dos módulos antigos**.

## ⚠️ Avisos

- Rascunhos e segredos ocultos ficam só no navegador do mestre. Faça cópias em **Cena → Exportar**.
- Texto e imagem de um hexágono sem pin ficam na cena, e um jogador com conhecimento técnico consegue ler. Para esconder de verdade, use um pin não publicado ou um segredo.
- A imagem do mapa no Atlas mostra a cena inteira aos jogadores, inclusive sob a névoa. O mestre decide em cada cena, na engrenagem do Atlas.
- Configure a grade antes de pintar. Se ela mudar depois, as fronteiras saem do lugar.
- O idioma segue o do Foundry. Para mudar só o módulo, use **Idioma do módulo** nas configurações.

## 🔌 API

```js
const api = game.modules.get("arkhron-hexes-horizons").api;
api.openAtlas(); // abre o Atlas de pins
api.toggleEditor(); // abre o editor de fronteiras (mestre)
api.roll("forest", "encounter"); // sorteia em uma tabela do módulo (mestre)
```

## 🔄 Atualizações

Use **Atualizar** em **Módulos Adicionais** na tela inicial do Foundry. Consulte as notas na [página de releases](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases).

## 🐛 Problemas e sugestões

Abra uma [**Issue**](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/issues) e inclua, quando possível:

- As versões do Foundry e do módulo.
- Os passos para reproduzir o problema.
- Uma captura de tela ou mensagem do console (F12).
- Os outros módulos ativos no mundo.

## 👤 Créditos e licença

**Desenvolvido por DM Arkhron.** As regiões são inspiradas no [Fronteiras por Hex](https://github.com/mestrehugorpg/fronteiras-hex), de Calangos e Catacumbas. O código e as tabelas foram escritos do zero.

[Licença Arkhron de uso e distribuição gratuita v1.0](LICENSE)

Uso em mesas pagas e comissionadas é permitido. A venda de cópias e a cobrança pelo acesso ao módulo exigem autorização.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
