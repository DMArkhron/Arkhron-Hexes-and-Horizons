# ⬡ Arkhron — Hexes & Horizons — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Pinta reinos y regiones en mapas hexagonales, marca lugares con pins y tira lo que el grupo encuentra en cada hexágono.

## 🎯 Funciones principales

- 🗺️ **Regiones pintadas** — Fronteras de colores con pincel de 1, 7 o 19 hexágonos, visibles u ocultas para los jugadores.
- 📍 **Pins ligados al hexágono** — El pin y el hexágono comparten imagen, texto y visibilidad. Los pins también funcionan en escenas sin hexágonos.
- 🪧 **Tarjeta del hexágono** — Imagen, descripción, gobierno, peligro, marcas y pins en un solo lugar.
- 🔒 **Secretos** — Cada pin guarda varios, con condición libre, como "Historia CD 15". Revélalos uno a uno.
- 📖 **Diarios nativos** — Crea un diario de Foundry para cada pin o vincula uno existente.
- 🏷️ **24 marcas** — Ruina, puerto, tesoro y otras, estampadas directamente en el mapa.
- 🎲 **Tablas de hexcrawl** — 17 terrenos, 81 tablas y 972 resultados, también en un compendio. Los textos están solo en portugués.
- 🎭 **Elenco** — Las criaturas de tu sistema aparecen en los resultados.
- 🌐 **Siete idiomas en la interfaz** — Portugués, inglés, español, ruso, alemán, francés e italiano.

## ⚙️ Compatibilidad

| Requisito | Versión |
| --- | --- |
| Foundry VTT | V13 y V14 |
| Sistema de juego | Cualquiera |
| Cuadrícula de la escena | Hexagonal para las regiones; cualquiera para los pins |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | Opcional |
| Arkhron — Hexes & Horizons | 0.4.1 |

## 📦 Instalación

1. En la pantalla inicial de Foundry, abre **Módulos → Instalar módulo**.
2. Pega la dirección de abajo en el campo **Manifest URL**.
3. Haz clic en **Instalar** y espera la descarga.
4. Abre tu mundo y activa **Arkhron - Hexes & Horizons** en **Gestionar módulos**.

```text
https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/latest/download/module.json
```

### Instalación manual

1. Descarga el [ZIP de la versión 0.4.1](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases/download/v0.4.1/module.zip).
2. Con Foundry cerrado, extrae el contenido en `Data/modules/arkhron-hexes-horizons`.
3. Comprueba que el manifiesto está en `Data/modules/arkhron-hexes-horizons/module.json`.
4. Abre Foundry y activa el módulo en tu mundo.

## 🎮 Primeros pasos

1. Abre una escena con cuadrícula hexagonal. En los controles de Token, haz clic en el **rodillo de pintura**.
2. En **Regiones**, haz clic en **Nueva región**, elige nombre, color y terreno, y pinta arrastrando en el mapa.
3. En **Hexágonos**, elige **Poner pin** y haz clic en un hexágono. Escribe la descripción y los secretos.
4. Cierra el editor y haz clic en el hexágono para abrir la tarjeta, revelar secretos o tirar un encuentro.
5. Pulsa **Alt+M** para abrir el Atlas, con la lista de todos los pins de la escena.

## 🖌️ Editor de fronteras

| Pestaña | Para qué |
| --- | --- |
| Regiones | Crear regiones, pintar y borrar |
| Hexágonos | Editar, poner pin, mostrar u ocultar y limpiar |
| Marcas | Estampar una marca en el mapa; otro clic la quita |
| Tiradas | Tirar en el hexágono elegido; abrir tablas, compendio y elenco |
| Escena | Campos de la tarjeta, exportar, importar y quitar |

**Terrenos:** Bosque, Selva, Llanura, Colinas, Montaña, Pantano, Desierto, Tierras devastadas, Tierra volcánica, Tundra y hielo, Costa, Río y lago, Mar abierto, Ciudad, Underdark (subterráneo), Reino feérico, Reino sombrío.

## 🧳 Si usas Map Pins

Hexes & Horizons sustituye a [Map Pins](https://github.com/DMArkhron/Arkhron-Map-Pins). Al abrir el mundo por primera vez, muestra los pins, borradores, secretos y diarios que encontró y pregunta si puede copiarlos. Los originales siguen en el mundo.

1. Abre el mundo en el mismo navegador o aplicación de siempre: los borradores y secretos se guardan ahí.
2. Acepta la copia y revisa el mapa.
3. Desactiva Map Pins para que los pins no aparezcan por duplicado.

Para repetirlo, abre el Atlas, haz clic en el engranaje y elige **Traer de los módulos antiguos**.

## ⚠️ Avisos

- Los borradores y secretos ocultos se guardan solo en el navegador del DJ. Haz copias en **Escena → Exportar**.
- El texto y la imagen de un hexágono sin pin se guardan en la escena, y un jugador con conocimientos técnicos puede leerlos. Para ocultar de verdad, usa un pin sin publicar o un secreto.
- La imagen del mapa en el Atlas muestra a los jugadores la escena completa, incluso bajo la niebla. El DJ decide en cada escena, en el engranaje del Atlas.
- Configura la cuadrícula antes de pintar. Si cambia después, las fronteras se desplazan.
- El idioma sigue el de Foundry. Para cambiar solo el módulo, usa **Idioma del módulo** en la configuración.

## 🔌 API

```js
const api = game.modules.get("arkhron-hexes-horizons").api;
api.openAtlas(); // abre el Atlas de pins
api.toggleEditor(); // abre el editor de fronteras (DJ)
api.roll("forest", "encounter"); // tira en una tabla del módulo (DJ)
```

## 🔄 Actualizaciones

Usa **Actualizar** en **Módulos** en la pantalla inicial de Foundry. Consulta las notas en la [página de releases](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/releases).

## 🐛 Problemas y sugerencias

Abre una [**Issue**](https://github.com/DMArkhron/Arkhron-Hexes-and-Horizons/issues) e incluye, si es posible:

- Las versiones de Foundry y el módulo.
- Los pasos para reproducir el problema.
- Una captura de pantalla o mensaje de la consola (F12).
- Los demás módulos activos en el mundo.

## 👤 Créditos y licencia

**Desarrollado por DM Arkhron.** Las regiones se inspiran en [Fronteiras por Hex](https://github.com/mestrehugorpg/fronteiras-hex), de Calangos e Catacumbas. El código y las tablas se escribieron desde cero.

[Licencia Arkhron de uso y distribución gratuita v1.0](LICENSES/Arkhron.es.md)

Se permite el uso en mesas de pago y por encargo. Vender copias o cobrar por el acceso al módulo requiere autorización.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
