/** Idioma do módulo: o do Foundry ou um escolhido só para ele, nas configurações. */
import { ID } from "./catalog.mjs";
import { LANGUAGES } from "./pin-i18n.mjs";

const AUTO = "auto";
/** Idioma em uso. Antes de as configurações existirem, vale o do Foundry. */
export function moduleLanguage() {
  let chosen = AUTO;
  try { chosen = game.settings.get(ID, "language"); } catch { /* ainda não registrada */ }
  return Object.hasOwn(LANGUAGES, chosen) ? chosen : game.i18n?.lang;
}

let loading = null;
/** Troca só os textos do módulo. O resto do Foundry continua no idioma dele. */
export const loadLanguage = () => loading ??= (async () => {
  const lang = moduleLanguage();
  if (lang === game.i18n.lang || !Object.hasOwn(LANGUAGES, lang)) return;
  const response = await fetch(foundry.utils.getRoute(`modules/${ID}/lang/${lang}.json`));
  if (!response.ok) throw new Error(`lang ${lang}: ${response.status}`);
  game.i18n.translations.AHA = (await response.json()).AHA;
  if (globalThis.canvas?.ready) ui.controls.render({ reset: true });
})().catch(error => console.error(`${ID} |`, error));

export function registerLanguage() {
  game.settings.register(ID, "language", {
    name: "AHA.Settings.language", hint: "Português (Brasil) • English • Español • Русский • Deutsch • Français • Italiano",
    scope: "client", config: true, type: String, choices: { [AUTO]: "AHA.Settings.languageAuto", ...LANGUAGES }, default: AUTO, requiresReload: true
  });
}
