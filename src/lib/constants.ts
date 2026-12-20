/**
 * მონაცემთა იდენტიფიკატორები (არა ინტერფეისის ტექსტი).
 * ისინი ინახება მომხმარებლის მონაცემებში, ამიტომ ენის ფაილში არ გადადის:
 * ენის შეცვლამ არსებული "ჩემი კრებული" არ უნდა გააუქმოს.
 */
export const DEFAULT_COLLECTION_TITLE = 'ჩემი კრებული';

/** რადიოს ძიების შედეგებში ქართული სადგურის ამოსაცნობი სიტყვა (ფილტრის ლოგიკა) */
export const GEORGIAN_NAME_HINT = 'ქართული';

/** ბოლოს გახსნილი რადიოს ტაბი ('radio' ქართული | 'world_radio' მსოფლიო) */
const RADIO_TAB_KEY = 'avma_radio_tab';
export const rememberRadioTab = (mode: string) => {
  try { localStorage.setItem(RADIO_TAB_KEY, mode); } catch { /* იგნორირება */ }
};
export const entryMode = <T extends string>(id: T): T | 'radio' | 'world_radio' => {
  if (id !== 'radio') return id;
  try { return localStorage.getItem(RADIO_TAB_KEY) === 'world_radio' ? 'world_radio' : 'radio'; } catch { return 'radio'; }
};
