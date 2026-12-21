/** ფერები ყდებისთვის: YouTube-ზე ყდიდან ამოღებული, სხვა შემთხვევაში id-დან გამოთვლილი */

export function hueOf(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 360;
}

/** ყდის ფერი id-დან (ლოკალური ტრეკები, პლეილისტები) */
export function sleeveColor(key: string): string {
  return `hsl(${hueOf(key)} 62% 52%)`;
}

const cache = new Map<string, string>();

/** ყდის დომინანტური ფერი (კანვასი 16×16). CORS-ის შეცდომისას — id-ზე დაფუძნებული ფერი. */
export function getCoverColor(url: string, fallbackKey: string): Promise<string> {
  const hit = cache.get(url);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const done = (c: string) => { cache.set(url, c); resolve(c); };
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 16;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        if (!ctx) return done(sleeveColor(fallbackKey));
        ctx.drawImage(img, 0, 0, 16, 16);
        const d = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]);
          const mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const sat = mx === 0 ? 0 : (mx - mn) / mx;
          const wt = 0.05 + sat * sat * (mx / 255); // ცოცხალი პიქსელები უფრო მძიმეა
          r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
        }
        r /= w; g /= w; b /= w;
        const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255;
        const l = (mx + mn) / 2;
        const s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
        let h = 0;
        if (mx !== mn) {
          const R = r / 255, G = g / 255, B = b / 255;
          if (mx === R) h = ((G - B) / (mx - mn)) % 6;
          else if (mx === G) h = (B - R) / (mx - mn) + 2;
          else h = (R - G) / (mx - mn) + 4;
          h = (h * 60 + 360) % 360;
        }
        // ყველა ფერი თანაბრად კითხვადი: საშუალო სიკაშკაშე და სისავსე
        done(`hsl(${Math.round(h)} ${Math.round(Math.min(78, Math.max(45, s * 100)))}% 52%)`);
      } catch {
        done(sleeveColor(fallbackKey));
      }
    };
    img.onerror = () => done(sleeveColor(fallbackKey));
    img.src = url;
  });
}
