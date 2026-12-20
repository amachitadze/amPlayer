/**
 * ინახავს მიმდინარე ენას store-თან სინქრონულად.
 * იმპორტირდება მხოლოდ main.tsx-იდან, რომ store და locales ერთმანეთს ციკლურად არ ეძახდნენ.
 */
import { useStore } from '../store/useStore';
import { setLanguage, isLanguage, DEFAULT_LANGUAGE } from './index';

// შენახული ენა, რომელიც აღარ არსებობს (მაგ. წაშლილი ფაილი), ნაგულისხმევით იცვლება
if (!isLanguage(useStore.getState().language)) useStore.setState({ language: DEFAULT_LANGUAGE });
setLanguage(useStore.getState().language);
useStore.subscribe((s, prev) => {
  if (s.language !== prev.language) setLanguage(s.language);
});
