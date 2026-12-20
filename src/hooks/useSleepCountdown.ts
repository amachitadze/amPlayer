import { useEffect,useRef,useState } from 'react';

/**
 * ძილის ტაიმერის უკუთვლა: აბრუნებს დარჩენილ დროს "წთ:წმ" ფორმატში (ან null).
 * ერთი ადგილი ყველა გვერდისთვის (ადრე ეს ეფექტი 6 კომპონენტში მეორდებოდა).
 * `onExpire` გამოიძახება ერთხელ, როცა დრო ამოიწურება.
 */
export function useSleepCountdown(endTime: number | null, onExpire?: () => void): string | null {
  const [remaining, setRemaining] = useState<string | null>(null);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;

  useEffect(() => {
    if (!endTime) {
      setRemaining(null);
      return;
    }
    const tick = () => {
      const diff = endTime - Date.now();
      if (diff <= 0) {
        setRemaining(null);
        expireRef.current?.();
        return false;
      }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${m}:${String(s).padStart(2, '0')}`);
      return true;
    };
    if (!tick()) return;
    const id = setInterval(() => { if (!tick()) clearInterval(id); }, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  return remaining;
}
