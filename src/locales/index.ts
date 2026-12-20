/**
 * ენების რეესტრი და ჩამტვირთავი.
 *
 * ახალი ენის დასამატებლად საკმარისია ფაილის კოპირება:
 *   src/locales/lang/en.ts  ->  src/locales/lang/de.ts   (ფაილის სახელი = ენის კოდი)
 * და meta.label-ის შეცვლა. რეესტრი ფაილებს თავად პოულობს. ენა ცალკე chunk-ად იტვირთება არჩევისას.
 * გამოტოვებული ფრაზა ავტომატურად იღებს ინგლისურს, შემდეგ ქართულს.
 */
import { useSyncExternalStore } from 'react';
import { ka } from './lang/ka';
import type { Translations, DeepPartial } from './types';

export type { Translations, DeepPartial } from './types';

export interface LanguageInfo {
  /** ენის სახელი თავად ამ ენაზე (გამოჩნდება არჩევის სიაში) */
  label: string;
  /** ტექსტის მიმართულება */
  dir?: 'ltr' | 'rtl';
  load: () => Promise<DeepPartial<Translations>>;
}

interface LangMeta { label?: string; dir?: 'ltr' | 'rtl' }

// ფაილების ავტომატური აღმოჩენა: lang/<კოდი>.ts ("_"-ით დაწყებული ფაილები იგნორირდება)
const metas = import.meta.glob<LangMeta>('./lang/[!_]*.ts', { eager: true, import: 'meta' });
const loaders = import.meta.glob<DeepPartial<Translations>>('./lang/[!_]*.ts', { import: 'default' });

export const LANGUAGES: Record<string, LanguageInfo> = Object.fromEntries(
  Object.keys(loaders).map((path) => {
    const code = path.replace(/^.*\/(.+)\.ts$/, '$1');
    const meta = metas[path] ?? {};
    return [code, { label: meta.label ?? code, dir: meta.dir, load: loaders[path] }];
  })
);

export type Language = string;
export const DEFAULT_LANGUAGE: Language = 'ka';
export const LANGUAGE_CODES: Language[] = [
  DEFAULT_LANGUAGE,
  ...Object.keys(LANGUAGES).filter((c) => c !== DEFAULT_LANGUAGE).sort(),
];
export const isLanguage = (v: unknown): v is Language =>
  typeof v === 'string' && v in LANGUAGES;

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge<T>(base: T, over: DeepPartial<T> | undefined): T {
  if (!over) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    if (v === undefined || v === '') continue;
    out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k], v as never) : v;
  }
  return out as T;
}

/** {name} ადგილების შევსება: fmt('გამარჯობა {name}', { name: 'ბექა' }) */
export function fmt(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

/** რიცხვითი ფორმა: plural(n, { one: '{n} სიმღერა', other: '{n} სიმღერა' }) */
export function plural(
  n: number,
  forms: { one?: string; other: string },
  lang: string = current.lang
): string {
  const rule = new Intl.PluralRules(lang).select(n);
  return fmt((rule === 'one' && forms.one) || forms.other, { n });
}

// ── შიდა მდგომარეობა ────────────────────────────────────────────
const raw: Record<string, DeepPartial<Translations>> = { ka };
const merged: Record<string, Translations> = { ka };
const listeners = new Set<() => void>();
const current: { lang: Language; dict: Translations } = { lang: DEFAULT_LANGUAGE, dict: ka };

async function ensure(lang: Language): Promise<DeepPartial<Translations>> {
  if (!raw[lang]) raw[lang] = await LANGUAGES[lang].load();
  return raw[lang]!;
}

function emit() {
  listeners.forEach((l) => l());
}

/** ენის გადართვა (ასინქრონულად ტვირთავს ფაილს, ჩატვირთვამდე წინა ენა რჩება) */
export async function setLanguage(lang: Language): Promise<void> {
  if (!isLanguage(lang)) lang = DEFAULT_LANGUAGE;
  if (!merged[lang]) {
    try {
      const own = await ensure(lang);
      // ჯაჭვი: ქართული <- ინგლისური <- არჩეული ენა
      const en = lang === 'ka' || lang === 'en' || !LANGUAGES.en ? undefined : await ensure('en');
      merged[lang] = deepMerge(deepMerge(ka, en), own);
    } catch (e) {
      console.warn('Locale load failed:', lang, e);
      return;
    }
  }
  current.lang = lang;
  current.dict = merged[lang]!;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = LANGUAGES[lang].dir ?? 'ltr';
  }
  emit();
}

export const getTranslations = (): Translations => current.dict;
export const getLanguage = (): Language => current.lang;

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** React ჰუკი: აბრუნებს მიმდინარე ენის ყველა ფრაზას; ენის შეცვლისას თავად განახლდება */
export function useT(): Translations {
  return useSyncExternalStore(subscribe, getTranslations, getTranslations);
}
