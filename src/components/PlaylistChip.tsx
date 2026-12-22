import React from 'react';

/** ყდების კოლაჟი: პირველი ოთხი ტრეკის ყდა, დანარჩენი — პლეილისტის ფერის ტონები */
export function Collage({ p, h, local, className = '' }: { p: any; h: number; local: boolean; className?: string }) {
  const ids: string[] = (p.tracks || []).filter((id: string) => !local && /^[\w-]{11}$/.test(id)).slice(0, 4);
  const tints = [46, 58, 38, 52];
  const cell = (i: number) => (ids[i]
    ? <img key={i} src={`https://i.ytimg.com/vi/${ids[i]}/default.jpg`} alt="" loading="lazy" className="w-full h-full object-cover" />
    : <span key={i} className="block w-full h-full" style={{ background: `hsl(${h} 50% ${tints[i]}%)` }} />);
  return (
    <span className={`overflow-hidden grid grid-cols-2 grid-rows-2 gap-px bg-[var(--bg-main)] ${className}`}>
      {ids.length === 1 ? <span className="col-span-2 row-span-2">{cell(0)}</span> : [0, 1, 2, 3].map(cell)}
    </span>
  );
}

/** რაოდენობის ბეჯი */
export function CountBadge({ n }: { n: number }) {
  return n > 0 ? <span className="absolute left-1 bottom-1 min-w-[18px] h-[16px] px-1 rounded-md bg-black/70 text-white text-[11px] font-bold leading-[16px] text-center tabular-nums">{n}</span> : null;
}

/** პლეილისტის ხატულა: ყდების კოლაჟი + რაოდენობა მარცხნივ; აქტიურს ვინილი გამოუჩანს */
export function PlaylistChip({ p, h, active, local, compact = false }: { p: any; h: number; active: boolean; local: boolean; compact?: boolean }) {
  return (
    <span className={`relative w-12 h-12 shrink-0 ${compact ? '' : 'mr-6'}`}>
      {active && !compact && (
        <span aria-hidden className="absolute -right-5 top-1.5 w-9 h-9 rounded-full bg-[#1d1d20]" style={{ boxShadow: 'inset 0 0 0 5px #2b2b30' }}>
          <span className="absolute left-[13px] top-[13px] w-2.5 h-2.5 rounded-full bg-[#FFC93C]" />
        </span>
      )}
      <Collage p={p} h={h} local={local} className="absolute inset-0 rounded-lg z-[1]" />
      <span className="absolute inset-0 z-[2]"><CountBadge n={p.tracks?.length || 0} /></span>
    </span>
  );
}
