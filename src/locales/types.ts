import type { ka } from './lang/ka';

/** ყველა ფრაზის სტრუქტურა; ქართული (ka.ts) არის ერთადერთი წყარო */
export type Translations = typeof ka;

export type DeepPartial<T> = T extends string
  ? string
  : { [K in keyof T]?: DeepPartial<T[K]> };
