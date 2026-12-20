import { getLanguage } from '../locales';

/**
 * ეპიზოდის თარიღის დამუშავება.
 * ახალი მონაცემები ISO ფორმატშია; ძველი (შენახული) ჩანაწერები შეიძლება იყოს "20.12.2026".
 * აბრუნებს მილისეკუნდებს, ან NaN თუ თარიღი ვერ ამოიცნო (მაგ. ძველი ტექსტური "20 დეკ. 2026").
 */
export function parseEpisodeDate(value: string | undefined): number {
  if (!value) return NaN;
  const dmy = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value.trim());
  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])).getTime();
  return new Date(value).getTime();
}

/** თარიღი ინტერფეისის მიმდინარე ენაზე; თუ ვერ ამოიცნო, ტექსტი უცვლელია */
export function formatEpisodeDate(value: string | undefined): string {
  const ms = parseEpisodeDate(value);
  if (isNaN(ms)) return value || '';
  try {
    return new Date(ms).toLocaleDateString(getLanguage(), { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}
